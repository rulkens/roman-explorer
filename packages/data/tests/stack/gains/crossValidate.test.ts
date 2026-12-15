import { expect, test } from 'vitest';
import { crossValidate } from '../../../src/utils/stack/gains/crossValidate';
import { median } from '../../../src/utils/noise/median';
import { seededGaussian } from '../../noise/seededGaussian';

const spread = (v: number[]) => 1.4826 * median(v.map((x) => Math.abs(x - median(v))));

test('crossValidate pulls measure an error inflation the weights do not carry', () => {
    // 24 keys, every pair an edge, claimed σ 0.01 but noise 3 × that: the pulls' spread should be ≈ 3.
    const lnGain = (i: number) => 0.1 * Math.sin(i);
    const keys = Array.from({ length: 24 }, (_, i) => `K${String(i).padStart(2, '0')}`);
    const ends = keys.flatMap((_, i) => keys.slice(i + 1).map((_, j) => [i, i + 1 + j]));
    const noise = seededGaussian(ends.length, 0.03, 7);
    const pairs = ends.map(([i, j], n) => ({
        a: keys[i],
        b: keys[j],
        d: lnGain(i) - lnGain(j) + noise[n],
        w: 1 / 0.01 ** 2,
        cells: 1,
        chi2: 1,
    }));
    // A key on one edge: held out, its ends share no training group, so it gives no pull.
    pairs.push({ ...pairs[0], b: 'Z', d: 0.5 });
    const { corrected, pulls } = crossValidate(pairs);
    expect(pulls).toHaveLength(ends.length);
    expect(Math.abs(median(corrected))).toBeLessThan(0.01);
    expect(spread(corrected)).toBeLessThan(0.04);
    expect(spread(pulls) / 3).toBeGreaterThan(0.75);
    expect(spread(pulls) / 3).toBeLessThan(1.25);
});
