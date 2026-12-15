import { expect, test } from 'vitest';
import { pairRatio } from '../../../src/utils/stack/gains/pairRatio';

// b values sit in the middle of bins [1,2), [2,4), [4,8), [8,16); the mean (a+b)/2 stays in the same bin.
const centres = [1.5, 3, 6, 12];

/** `counts[k]` samples at centres[k], a = scale·b + offset (+ bump on the bins in `bumped`). */
function build(counts: number[], scale: number, offset: number, bumped: number[] = [], bump = 0) {
    const a: number[] = [];
    const b: number[] = [];
    counts.forEach((n, k) => {
        for (let i = 0; i < n; i++) {
            b.push(centres[k]);
            a.push(scale * centres[k] + offset + (bumped.includes(k) ? bump : 0));
        }
    });
    return { a, b };
}

test('pairRatio reads the scale and ignores an offset', () => {
    // The last bin holds 29 samples, one under GAIN_BIN_MIN_SAMPLES, so it is dropped: w = 40 + 50 + 60.
    const { a, b } = build([40, 50, 60, 29], 0.941, 0.3);
    const ratio = pairRatio(a, b)!;
    expect(Math.abs(ratio.d - Math.log(0.941))).toBeLessThan(1e-6);
    expect(ratio.w).toBe(150);
});

test("pairRatio gives null when the bins' b medians differ by one float32 ulp", () => {
    // The means fall in four bins (3, 6, 12, 24), but b steps by one float32 ulp of 3 (the medians are float32): sxx is tiny and non-zero.
    const a: number[] = [];
    const b: number[] = [];
    [3, 6, 12, 24].forEach((mean, k) => {
        for (let i = 0; i < 40; i++) {
            b.push(3 + k * 2 ** -22);
            a.push(2 * mean - b[b.length - 1]);
        }
    });
    expect(pairRatio(a, b)).toBeNull();
});

test('pairRatio weighs bins by their counts', () => {
    // Bins 0-2 on the line (scale 1); bin 3 is lifted by 1, with 30 samples or with 300.
    const light = build([300, 300, 300, 30], 1, 0, [3], 1);
    const heavy = build([30, 30, 30, 300], 1, 0, [3], 1);
    const dLight = pairRatio(light.a, light.b)!.d;
    const dHeavy = pairRatio(heavy.a, heavy.b)!.d;
    expect(dLight).toBeGreaterThan(0);
    expect(dHeavy).toBeGreaterThan(dLight * 2);
});
