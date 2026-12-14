import { expect, test } from 'vitest';
import { skyOffsets } from '../../src/utils/stack/skyOffsets';
import { skySamples } from '../../src/utils/stack/skySamples';

/** A visit over `n` pixels: `value(p)` where `input(p)` names its one input, NaN with an empty context elsewhere. */
function visit(n: number, value: (p: number) => number, input: (p: number) => number | null) {
    const data = new Float32Array(n).fill(NaN);
    const context = new Uint32Array(n);
    for (let p = 0; p < n; p++) {
        const i = input(p);
        if (i === null) continue;
        data[p] = value(p);
        context[p] = 1 << i;
    }
    return skySamples(data, context, 1, 1);
}

// Sky plus signal both visits see: a ramp with a bump, so no node's level is a constant.
const sky = (p: number) => 10 + 0.001 * p + (p % 7 === 0 ? 3 : 0);

test('skyOffsets recovers per-input offsets from shared samples and sums them to zero', () => {
    const a = visit(
        2000,
        (p) => sky(p) + (p < 1000 ? 0 : 2.7),
        (p) => (p < 1000 ? 0 : 1),
    );
    const b = visit(
        2000,
        (p) => sky(p) - 1.5,
        () => 0,
    );
    const [[a0, a1], [b0]] = skyOffsets([a, b], 1000);
    // The true offsets less their count-weighted mean, (1000·0 + 1000·2.7 + 2000·(−1.5)) / 4000 = −0.075.
    expect(a0).toBeCloseTo(0.075, 5);
    expect(a1).toBeCloseTo(2.775, 5);
    expect(b0).toBeCloseTo(-1.425, 5);
});

test('skyOffsets gives 0 to an input that shares too few samples', () => {
    const a = visit(2000, sky, () => 0);
    const b = visit(
        2000,
        (p) => sky(p) + 1,
        () => 0,
    );
    const c = visit(
        2000,
        (p) => sky(p) + 5,
        (p) => (p < 999 ? 0 : null),
    );
    const offsets = skyOffsets([a, b, c], 1000);
    expect(offsets[2][0]).toBe(0);
    expect(offsets[0][0]).toBeCloseTo(-0.5, 5);
    expect(offsets[1][0]).toBeCloseTo(0.5, 5);
});

test('skySamples keeps only single-input pixels, and reads inputs past 32 from the next plane', () => {
    const data = new Float32Array([1, 2, 3, 4]);
    // Two planes of four pixels: pixel 0 is input 2, pixel 1 is input 35 (bit 3 of plane 1),
    // pixel 2 has two inputs, pixel 3 none.
    const context = new Uint32Array([0b100, 0, 0b11, 0, 0, 0b1000, 0, 0]);
    const samples = skySamples(data, context, 2, 1);
    expect([...samples.pixels]).toEqual([0, 1]);
    expect([...samples.values]).toEqual([1, 2]);
    expect([...samples.inputs]).toEqual([2, 35]);
});

test('skySamples takes every stride-th pixel', () => {
    const data = new Float32Array(10).fill(1);
    const context = new Uint32Array(10).fill(1);
    expect([...skySamples(data, context, 1, 3).pixels]).toEqual([0, 3, 6, 9]);
});
