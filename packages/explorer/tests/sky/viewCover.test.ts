import { ang2vec, vec2pix_nest } from '@hscmap/healpix';
import { MAX_RANGES } from '@roman-explorer/api/api.constants';
import { DEG, HP_ORDER } from '@roman-explorer/data/skycells.constants';
import { expect, test } from 'vitest';
import { viewCover } from '../../src/utils/sky/viewCover';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const pixelOf = (ra: number, dec: number) =>
    vec2pix_nest(2 ** HP_ORDER, ang2vec((90 - dec) * DEG, ra * DEG));
const covers = (ranges: Vec2[], ra: number, dec: number) => {
    const p = pixelOf(ra, dec);
    return ranges.some(([a, b]) => a <= p && p <= b);
};

test('viewCover covers both sides of RA 0', () => {
    const ranges = viewCover([0, 0], 1);
    expect(covers(ranges, 359.9, 0)).toBe(true);
    expect(covers(ranges, 0.1, 0)).toBe(true);
    expect(covers(ranges, 180, 0)).toBe(false);
});

test('viewCover covers around the pole', () => {
    const ranges = viewCover([0, -90], 1);
    expect(covers(ranges, 45, -89.5)).toBe(true);
    expect(covers(ranges, 225, -89.5)).toBe(true);
});

test('viewCover pads by a skycell radius', () => {
    expect(covers(viewCover([10, 20], 1), 10, 21.05)).toBe(true);
});

test('viewCover stays at or under MAX_RANGES sorted, non-overlapping ranges', () => {
    const ranges = viewCover([52.4, -52.5], 3);
    expect(ranges.length).toBeGreaterThan(0);
    expect(ranges.length).toBeLessThanOrEqual(MAX_RANGES);
    ranges.forEach(([a, b], i) => {
        expect(a).toBeLessThanOrEqual(b);
        if (i > 0) expect(a).toBeGreaterThan(ranges[i - 1][1] + 1); // adjacent ranges are merged
    });
});

test('viewCover coarsens on merged ranges, so a 3 deg disc keeps its fine order', () => {
    // 2413 order-9 pixels merge into 81 ranges; counting pixels would have coarsened to order 5.
    const ranges = viewCover([292.35, 44.59], 3);
    const cells = ranges.reduce((sum, [a, b]) => sum + b - a + 1, 0);
    expect(ranges.length).toBeLessThanOrEqual(MAX_RANGES);
    expect(cells).toBeLessThan(2600);
});
