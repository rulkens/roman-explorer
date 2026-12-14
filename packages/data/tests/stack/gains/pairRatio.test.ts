import { expect, test } from 'vitest';
import { pairRatio } from '../../../src/utils/stack/gains/pairRatio';

test('pairRatio reads the scale and ignores an offset', () => {
    const b = Array.from({ length: 4000 }, (_, i) => 1 + (399 * i) / 3999);
    const a = b.map((v) => 0.941 * v + 0.3);
    const ratio = pairRatio(a, b)!;
    expect(Math.abs(ratio.d - Math.log(0.941))).toBeLessThan(1e-3);
    // Samples whose mean falls in a bin below 512 and at or above 0.5, in bins of ≥ 30.
    expect(ratio.w).toBeGreaterThan(3000);
    expect(ratio.w).toBeLessThanOrEqual(4000);
});

test('pairRatio gives null without a lever arm', () => {
    const b = Array.from({ length: 500 }, (_, i) => 0.6 + (0.3 * i) / 499);
    expect(
        pairRatio(
            b.map((v) => v * 0.9),
            b,
        ),
    ).toBeNull();
});
