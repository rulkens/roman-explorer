import { expect, test } from 'vitest';
import { skyOffsets } from '../../src/utils/stack/skyOffsets';
import { skySamples } from '../../src/utils/stack/skySamples';

/** A visit over `n` pixels: `value(p)` where `context(p)` names its inputs (a bit each), NaN where it names none. */
function visit(n: number, value: (p: number) => number, context: (p: number) => number) {
    const data = new Float32Array(n).fill(NaN);
    const words = new Uint32Array(n);
    for (let p = 0; p < n; p++) {
        words[p] = context(p);
        if (words[p]) data[p] = value(p);
    }
    return skySamples(data, words, 1, 1);
}

// Sky plus signal both visits see: a ramp with a bump, so no node's level is a constant.
const sky = (p: number) => 10 + 0.001 * p + (p % 7 === 0 ? 3 : 0);

test("skyOffsets recovers each input combination's offset from shared samples and sums them to zero", () => {
    const a = visit(
        2000,
        (p) => sky(p) + (p < 1000 ? 0 : 2.7),
        (p) => (p < 1000 ? 0b1 : 0b10),
    );
    const b = visit(
        2000,
        (p) => sky(p) - 1.5,
        () => 0b1,
    );
    const [oa, ob] = skyOffsets([a, b], 1000).visits;
    // The true offsets less their count-weighted mean, (1000·0 + 1000·2.7 + 2000·(−1.5)) / 4000 = −0.075.
    expect(oa.combos.get('1')).toBeCloseTo(0.075, 5);
    expect(oa.combos.get('2')).toBeCloseTo(2.775, 5);
    expect(ob.combos.get('1')).toBeCloseTo(-1.425, 5);
    expect(oa.inputs).toEqual([oa.combos.get('1'), oa.combos.get('2')]);
});

test('skyOffsets gives 0 to an input of a visit that shares too few samples', () => {
    const a = visit(2000, sky, () => 0b1);
    const b = visit(
        2000,
        (p) => sky(p) + 1,
        () => 0b1,
    );
    const c = visit(
        2000,
        (p) => sky(p) + 5,
        (p) => (p < 999 ? 0b1 : 0),
    );
    const [oa, ob, oc] = skyOffsets([a, b, c], 1000).visits;
    expect(oc.combos.size).toBe(0);
    expect(oc.inputs).toEqual([0]);
    expect(oa.combos.get('1')).toBeCloseTo(-0.5, 5);
    expect(ob.combos.get('1')).toBeCloseTo(0.5, 5);
});

test('skyOffsets gives a multi-input combination its own offset, not the mean of its inputs', () => {
    // Inputs 0 and 1 sit at +1 and +3 alone, and at +1.5 where both made a pixel (drizzle weighted input 0
    // more there): the mean of the two inputs would say +2.
    const a = visit(
        3000,
        (p) => sky(p) + [1, 3, 1.5][Math.floor(p / 1000)],
        (p) => [0b1, 0b10, 0b11][Math.floor(p / 1000)],
    );
    const b = visit(3000, sky, () => 0b1);
    const [oa, ob] = skyOffsets([a, b], 1000).visits;
    // Count-weighted mean of the true offsets: (1000·1 + 1000·3 + 1000·1.5 + 3000·0) / 6000 = 11/12.
    expect(oa.combos.get('3')! - oa.combos.get('1')!).toBeCloseTo(0.5, 5);
    expect(oa.combos.get('3')).toBeCloseTo(1.5 - 11 / 12, 5);
    expect(ob.combos.get('1')).toBeCloseTo(-11 / 12, 5);
});

test('an input that is never alone takes its visit’s mean offset', () => {
    // Input 1 only ever shares pixels with input 0, so it has no single-input node.
    const a = visit(
        2000,
        (p) => sky(p) + (p < 1000 ? 2 : 4),
        (p) => (p < 1000 ? 0b1 : 0b11),
    );
    const b = visit(2000, sky, () => 0b1);
    const [oa] = skyOffsets([a, b], 1000).visits;
    // Visit a's matched nodes, 1000 samples each: (o_1 + o_3) / 2.
    expect(oa.inputs[1]).toBeCloseTo((oa.combos.get('1')! + oa.combos.get('3')!) / 2, 5);
});

test('skyOffsets keeps one visit level when its combinations match different visits that share nothing', () => {
    // A's input 0 meets only B (pixels 0–999), its input 1 only C (1000–1999); B and C never meet. A is
    // level throughout, B sits 1 over it and C 3 over: two components, unless A's own nodes are tied.
    const a = visit(2000, sky, (p) => (p < 1000 ? 0b1 : 0b10));
    const b = visit(
        2000,
        (p) => sky(p) + 1,
        (p) => (p < 1000 ? 0b1 : 0),
    );
    const c = visit(
        2000,
        (p) => sky(p) + 3,
        (p) => (p < 1000 ? 0 : 0b1),
    );
    const [oa, ob, oc] = skyOffsets([a, b, c], 1000).visits;
    // One gauge, 1000 samples a node: 1000·(o + o + (o + 1) + (o + 3)) = 0, so o = −1.
    expect(oa.combos.get('1')).toBeCloseTo(-1, 3);
    expect(oa.combos.get('2')).toBeCloseTo(-1, 3);
    expect(ob.combos.get('1')).toBeCloseTo(0, 3);
    expect(oc.combos.get('1')).toBeCloseTo(2, 3);
});

test('skySamples keeps every made pixel with its combination, and reads inputs past 32 from the next plane', () => {
    const data = new Float32Array([1, 2, 3, 4]);
    // Two planes of four pixels: pixel 0 is input 2, pixel 1 input 35 (bit 3 of plane 1), pixel 2 inputs
    // 0 and 1, pixel 3 none.
    const context = new Uint32Array([0b100, 0, 0b11, 0, 0, 0b1000, 0, 0]);
    const samples = skySamples(data, context, 2, 1);
    expect([...samples.pixels]).toEqual([0, 1, 2]);
    expect([...samples.values]).toEqual([1, 2, 3]);
    expect([...samples.combos].map((c) => samples.keys[c])).toEqual(['4,0', '0,8', '3,0']);
    expect([...samples.combos].map((c) => samples.inputs[c])).toEqual([[2], [35], [0, 1]]);
});

test('skySamples takes every stride-th pixel', () => {
    const data = new Float32Array(10).fill(1);
    const context = new Uint32Array(10).fill(1);
    expect([...skySamples(data, context, 1, 3).pixels]).toEqual([0, 3, 6, 9]);
});
