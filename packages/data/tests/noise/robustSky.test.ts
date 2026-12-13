import { expect, test } from 'vitest';
import { robustSky } from '../../src/utils/noise/robustSky';
import { seededGaussian } from './seededGaussian';

test('robustSky clips an outlier by hand', () => {
    // Pass 1: median 4, MAD 3 (σ 4.4478), 100 dropped; pass 2: median 3, MAD 1.5, nothing dropped.
    expect(robustSky(new Float32Array([1, 2, 4, 8, 100]), 3)?.sigma).toBeCloseTo(2.2239, 6);
});

test('robustSky answers null for fewer than minCount finite values', () => {
    expect(robustSky(new Float32Array([1, NaN, 2, Infinity]), 3)).toBeNull();
});

test('robustSky answers null for a constant cell, never a σ of 0', () => {
    expect(robustSky(new Float32Array(200).fill(0.5), 100)).toBeNull();
});

test('robustSky finds the sky σ under sources', () => {
    const sky = seededGaussian(10_000, 0.1);
    const sources = Float32Array.from({ length: 1000 }, (_, i) => 5 + (45 * i) / 999);
    const { sigma } = robustSky(new Float32Array([...sky, ...sources]), 100)!;
    expect(Math.abs(sigma - 0.1) / 0.1).toBeLessThan(0.03);
});

test('the sky is the median of the clipped window', () => {
    const noise = seededGaussian(10_000, 0.002);
    const values = Float32Array.from(noise, (v, i) => (i % 20 === 0 ? 1 : 0.1 + v));
    expect(Math.abs(robustSky(values, 100)!.sky - 0.1)).toBeLessThan(0.0002);
});

test('the sky of a hand window is the median left after clipping', () => {
    // Median 4 and σ 4.4478 drop 100; the window [1, 2, 4, 8] has median 3.
    expect(robustSky(new Float32Array([1, 2, 4, 8, 100]), 3)?.sky).toBe(3);
});
