import { expect, test } from 'vitest';
import { pairBins } from '../../../src/utils/stack/gains/pairBins';
import { seededGaussian } from '../../noise/seededGaussian';

test('pairBins gives each side its median and the standard error 1.2533 · σ / √n', () => {
    // 5000 samples near 3 MJy/sr, b with σ 0.2 and a with σ 0.1, all in the bin [2, 4);
    // 9 more near 12 make a bin under GAIN_BIN_MIN_SAMPLES.
    const n = 5000;
    const b = [...seededGaussian(n, 0.2, 7).map((v) => v + 3), ...new Array(9).fill(12)];
    const a = [...seededGaussian(n, 0.1, 8).map((v) => v + 3), ...new Array(9).fill(12)];
    const bins = pairBins(a, b);
    expect(bins).toHaveLength(1);
    const [{ x, y, n: count, ex, ey }] = bins;
    expect(count).toBe(n);
    expect(x).toBeCloseTo(3, 1);
    expect(y).toBeCloseTo(3, 1);
    expect(ex / ((1.2533 * 0.2) / Math.sqrt(n))).toBeCloseTo(1, 1);
    expect(ey / ((1.2533 * 0.1) / Math.sqrt(n))).toBeCloseTo(1, 1);
});
