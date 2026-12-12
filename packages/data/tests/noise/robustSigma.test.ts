import { expect, test } from 'vitest';
import { robustSigma } from '../../src/utils/noise/robustSigma';
import { seededGaussian } from './seededGaussian';

test('robustSigma clips an outlier by hand', () => {
    // Pass 1: median 4, MAD 3 (σ 4.4478), 100 dropped; pass 2: median 3, MAD 1.5, nothing dropped.
    expect(robustSigma(new Float32Array([1, 2, 4, 8, 100]), 3)).toBeCloseTo(2.2239, 6);
});

test('robustSigma answers null for fewer than minCount finite values', () => {
    expect(robustSigma(new Float32Array([1, NaN, 2, Infinity]), 3)).toBeNull();
});

test('robustSigma answers null for a constant cell, never a σ of 0', () => {
    expect(robustSigma(new Float32Array(200).fill(0.5), 100)).toBeNull();
});

test('robustSigma finds the sky σ under sources', () => {
    const sky = seededGaussian(10_000, 0.1);
    const sources = Float32Array.from({ length: 1000 }, (_, i) => 5 + (45 * i) / 999);
    const sigma = robustSigma(new Float32Array([...sky, ...sources]), 100)!;
    expect(Math.abs(sigma - 0.1) / 0.1).toBeLessThan(0.03);
});
