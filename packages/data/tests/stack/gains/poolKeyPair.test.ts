import { expect, test } from 'vitest';
import type { GainBin } from '../../../src/@types/gains/GainBin';
import type { GainObservation } from '../../../src/@types/gains/GainObservation';
import { poolKeyPair } from '../../../src/utils/stack/gains/poolKeyPair';
import { seededGaussian } from '../../noise/seededGaussian';

const N = 2000;
// A median's standard error for a sample σ of 0.1 MJy/sr: 1.2533 · 0.1 / √2000.
const E = (1.2533 * 0.1) / Math.sqrt(N);
const octaves = [1.5, 3, 6, 12, 24];

/** One cell's bins: y = slope·x + offset at each x, exact. */
const cell = (xs: number[], slope: number, offset: number, n = N, e = E): GainObservation => ({
    a: 'A',
    b: 'B',
    bins: xs.map((x) => ({ x, y: slope * x + offset, n, ex: e, ey: e })),
});
const s = (pooled: { d: number }) => Math.exp(pooled.d);
const sigma = (pooled: { d: number; w: number }) => s(pooled) / Math.sqrt(pooled.w);

test('poolKeyPair rejects a ratio that changes with brightness (F106 WFI03 / WFI04)', () => {
    // Per-bin a/b of 0.31, 0.22, 0.18, 0.18, 0.19, each bin's mean (a+b)/2 at 1.5…24 MJy/sr.
    const ratios = [0.31, 0.22, 0.18, 0.18, 0.19];
    const bins: GainBin[] = ratios.map((r, k) => {
        const x = (2 * octaves[k]) / (1 + r);
        return { x, y: r * x, n: 4000, ex: 0.002, ey: 0.002 };
    });
    expect(poolKeyPair([{ a: 'A', b: 'B', bins }])).toMatchObject({ reason: 'scatter' });
});

test('poolKeyPair reads one slope through five cells with different sky offsets', () => {
    const offsets = [-0.5, -0.2, 0.1, 0.4, 0.8];
    const observations = offsets.map((c, o) => {
        const [gx, gy] = [seededGaussian(5, E, 2 * o + 1), seededGaussian(5, E, 2 * o + 2)];
        const { bins, ...keys } = cell(octaves, 0.941, c);
        return {
            ...keys,
            bins: bins.map((bin, i) => ({ ...bin, x: bin.x + gx[i], y: bin.y + gy[i] })),
        };
    });
    const pooled = poolKeyPair(observations);
    expect(pooled).not.toHaveProperty('reason');
    expect(pooled.cells).toBe(5);
    expect(Number.isFinite(sigma(pooled))).toBe(true);
    expect(sigma(pooled)).toBeLessThan(0.01);
    expect(Math.abs(s(pooled) - 0.941)).toBeLessThan(2 * sigma(pooled));
});

test('poolKeyPair accepts one clean cell and reads its slope past the offset', () => {
    const pooled = poolKeyPair([cell([1.5, 3, 6, 12], 0.941, 0.3)]);
    expect(pooled).not.toHaveProperty('reason');
    expect(pooled.d).toBeCloseTo(Math.log(0.941), 6);
});

test('poolKeyPair rejects too short a lever, and a one-bin cell does not lengthen it', () => {
    // b spans 1.8…5 (2.8×, under 4); the cell at x = 100 has one bin, so it has no slope to give.
    const narrow = cell([1.8, 3, 5], 1, 0);
    expect(poolKeyPair([narrow])).toMatchObject({ reason: 'lever' });
    expect(poolKeyPair([narrow, cell([100], 1, 0)])).toMatchObject({ reason: 'lever' });
});

test('poolKeyPair rejects a fit with no degree of freedom left', () => {
    expect(poolKeyPair([cell([1.5, 24], 1, 0)])).toMatchObject({ reason: 'bins' });
    expect(poolKeyPair([cell([1.5], 1, 0), cell([24], 1, 0)])).toMatchObject({ reason: 'bins' });
});
