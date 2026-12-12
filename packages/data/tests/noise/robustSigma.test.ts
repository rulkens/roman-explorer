import { expect, test } from 'vitest';
import { robustSigma } from '../../src/utils/noise/robustSigma';
import { seededGaussian } from './seededGaussian';

test('robustSigma clips an outlier by hand', () => {
    // Pass 1: median 3, MAD 1, 100 dropped; pass 2: median 2.5, MAD 1, nothing dropped.
    expect(robustSigma(new Float32Array([1, 2, 3, 4, 100]), 3)).toBeCloseTo(1.4826, 6);
});

test('robustSigma answers null for fewer than minCount finite values', () => {
    expect(robustSigma(new Float32Array([1, NaN, 2, Infinity]), 3)).toBeNull();
});

test('robustSigma finds the sky σ under sources', () => {
    const sky = seededGaussian(10_000, 0.1);
    const sources = Float32Array.from({ length: 1000 }, (_, i) => 5 + (45 * i) / 999);
    const sigma = robustSigma(new Float32Array([...sky, ...sources]), 100)!;
    expect(Math.abs(sigma - 0.1) / 0.1).toBeLessThan(0.03);
});
