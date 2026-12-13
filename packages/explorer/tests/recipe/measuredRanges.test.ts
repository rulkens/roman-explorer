import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { describe, expect, it } from 'vitest';
import { measuredRanges } from '../../src/utils/display/measuredRanges';

// Fine bins over asinh(v) in [0, 3]; each percentile lands mid-bin, within half a bin of the value asked for.
const BINS = 30000;
const BIN = 3 / BINS;

/** A histogram whose p5, p50 and p99.5 are the given values (MJy/sr), each to within one bin. */
function histogramAt(p5: number, p50: number, p995: number): Histogram {
    const counts = new Array<number>(BINS).fill(0);
    const bin = (v: number) => Math.floor(Math.asinh(v) / BIN);
    // Of 1000 counts, the p5 bin holds 40–60, p50's 60–940, p99.5's 990–1000: each target is its bin's midpoint.
    counts[0] += 40;
    counts[bin(p5)] += 20;
    counts[bin(p50)] += 880;
    counts[bin((p50 + p995) / 2)] += 50;
    counts[bin(p995)] += 10;
    return { min: 0, max: 3, counts };
}

const A = histogramAt(1, 1.2, 3);
const B = histogramAt(2, 2.6, 5);
const stats = { F062: A, F158: B };

describe('measuredRanges', () => {
    it('gives each filter its own low percentile as sky', () => {
        const out = measuredRanges({ low: 5, high: 99.5 }, ['F062', 'F158'], stats);
        expect(out.F062.sky).toBeCloseTo(1, 3);
        expect(out.F158.sky).toBeCloseTo(2, 3);
        expect(out.F062.spread).toBeCloseTo(2, 3);
        expect(out.F158.spread).toBeCloseTo(3, 3);
    });

    it('a filter with no histogram is absent', () => {
        const out = measuredRanges({ low: 5, high: 99.5 }, ['F062', 'F106'], stats);
        expect(Object.keys(out)).toEqual(['F062']);
        expect(out.F062.sky).toBeCloseTo(1, 3);
    });
});
