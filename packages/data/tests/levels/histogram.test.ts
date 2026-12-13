import { expect, test } from 'vitest';
import { histogramPercentile } from '../../src/utils/levels/histogramPercentile';
import { levelHistogram } from '../../src/utils/levels/levelHistogram';
import { mergeHistograms } from '../../src/utils/levels/mergeHistograms';
import {
    HISTOGRAM_ASINH_MAX,
    HISTOGRAM_ASINH_MIN,
    HISTOGRAM_BINS,
} from '../../src/utils/levels/levels.constants';

const image = (values: number[]) => ({
    width: values.length,
    height: 1,
    data: new Float32Array(values),
});
/** Bin width in v at value `v`: d(sinh u) = cosh u du. */
const binWidth = (v: number) =>
    ((HISTOGRAM_ASINH_MAX - HISTOGRAM_ASINH_MIN) / HISTOGRAM_BINS) * Math.sqrt(1 + v * v);

function mulberry32(seed: number) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

test('histogramPercentile on a small set', () => {
    const h = levelHistogram(image([1, 1, 1, 1, 2, 2, 3, 100]));
    expect(Math.abs(histogramPercentile(h, 0) - 1)).toBeLessThan(binWidth(1));
    expect(Math.abs(histogramPercentile(h, 100) - 100)).toBeLessThan(binWidth(100));
    // 4 of 8 values are 1: the CDF is flat at 0.5 from 1 to 2, so any value in [1, 2] is a median.
    const median = histogramPercentile(h, 50);
    expect(median).toBeGreaterThan(1 - binWidth(1));
    expect(median).toBeLessThan(2 + binWidth(2));
});

test('merged percentiles equal one histogram over both sets', () => {
    const rand = mulberry32(42);
    const draw = (n: number) => Array.from({ length: n }, () => Math.sinh(-4 + 13 * rand()));
    const a = draw(5000);
    const b = draw(3000).map((v) => v * 0.1);
    const merged = mergeHistograms(levelHistogram(image(a)), levelHistogram(image(b)));
    const joint = levelHistogram(image([...a, ...b]));
    for (const q of [2, 50, 98, 99.5])
        expect(histogramPercentile(merged, q)).toBe(histogramPercentile(joint, q));
});

test('percentiles of a narrow sky land within a tenth of its σ', () => {
    // A level-2 extragalactic sky: mean 0.1, σ 0.002 MJy/sr (Box–Muller from a seeded uniform).
    const rand = mulberry32(7);
    const sky = Array.from(
        { length: 200_000 },
        () => 0.1 + 0.002 * Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()),
    );
    const sorted = [...sky].sort((a, b) => a - b);
    const h = levelHistogram(image(sky));
    for (const q of [5, 50]) {
        const exact = sorted[Math.floor((q / 100) * sorted.length)];
        expect(Math.abs(histogramPercentile(h, q) - exact)).toBeLessThan(0.0002);
    }
});

test('levelHistogram ignores no data (NaN) and saturation (+Infinity)', () => {
    const h = levelHistogram(image([1, NaN, 2, Infinity, 3, NaN]));
    expect(h.counts.reduce((s, c) => s + c, 0)).toBe(3);
});

test('mergeHistograms throws when bins differ', () => {
    const h = levelHistogram(image([1]));
    expect(() => mergeHistograms(h, { ...h, counts: h.counts.slice(1) })).toThrow();
});
