import { expect, test } from 'vitest';
import type { PairRatio } from '../../../src/@types/gains/PairRatio';
import { pairRatio } from '../../../src/utils/stack/gains/pairRatio';

// b values sit in the middle of bins [1,2), [2,4), [4,8), [8,16); the mean (a+b)/2 stays in the same bin.
const centres = [1.5, 3, 6, 12];

/** `counts[k]` samples at `at[k]`, a = scale·b + offset (+ bump on the bins in `bumped`). */
function build(
    counts: number[],
    scale: number,
    offset: number,
    bumped: number[] = [],
    bump = 0,
    at = centres,
) {
    const a: number[] = [];
    const b: number[] = [];
    counts.forEach((n, k) => {
        for (let i = 0; i < n; i++) {
            b.push(at[k]);
            a.push(scale * at[k] + offset + (bumped.includes(k) ? bump : 0));
        }
    });
    return { a, b };
}

test('pairRatio reads the scale and ignores an offset', () => {
    // The last bin holds 29 samples, one under GAIN_BIN_MIN_SAMPLES, so it is dropped: w = 40 + 50 + 60.
    const { a, b } = build([40, 50, 60, 29], 0.941, 0.3);
    const ratio = pairRatio(a, b) as PairRatio;
    expect(Math.abs(ratio.d - Math.log(0.941))).toBeLessThan(1e-6);
    expect(ratio.w).toBe(150);
});

test('pairRatio weighs bins by their counts', () => {
    // Bins 0-2 on the line (scale 1); bin 3 is lifted by 0.02, with 30 samples or with 300.
    const light = build([300, 300, 300, 30], 1, 0, [3], 0.02);
    const heavy = build([30, 30, 30, 300], 1, 0, [3], 0.02);
    const dLight = (pairRatio(light.a, light.b) as PairRatio).d;
    const dHeavy = (pairRatio(heavy.a, heavy.b) as PairRatio).d;
    expect(dLight).toBeGreaterThan(0);
    expect(dHeavy).toBeGreaterThan(dLight * 2);
});

test('pairRatio rejects a pair whose ratio changes with brightness (F106 WFI03 / WFI04)', () => {
    // Per-bin a/b of 0.31, 0.22, 0.18, 0.18, 0.19, b placed so each mean sits in one of the bins 1…32.
    const ratios = [0.31, 0.22, 0.18, 0.18, 0.19];
    const means = [1.5, 3, 6, 12, 24];
    const a: number[] = [];
    const b: number[] = [];
    ratios.forEach((r, k) => {
        const bk = (2 * means[k]) / (1 + r);
        for (let i = 0; i < 40; i++) {
            a.push(r * bk);
            b.push(bk);
        }
    });
    expect(pairRatio(a, b)).toEqual({ reason: 'scatter' });
});

test('pairRatio rejects a clean scale too far from 1', () => {
    const { a, b } = build([40, 40, 40, 40], 0.8, 0);
    expect(pairRatio(a, b)).toEqual({ reason: 'ratio' });
});

test('pairRatio rejects three bins that span less than the lever', () => {
    // Octave bins: three of them need more than a factor 2, so b spans 1.8…5 (2.8×, under 4).
    const { a, b } = build([40, 40, 40], 1, 0, [], 0, [1.8, 3, 5]);
    expect(pairRatio(a, b)).toEqual({ reason: 'lever' });
});
