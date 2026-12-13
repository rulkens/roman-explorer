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
    it('neutral sky lands every filter median at one level', () => {
        // A: spread 2, median 0.1 of it above p5; B: spread 3, 0.2. t = 0.15, sky = p50 − t · spread.
        const out = measuredRanges(
            { low: 5, high: 99.5, skyFrom: 'neutral' },
            ['F062', 'F158'],
            stats,
        );
        expect(out.F062.sky).toBeCloseTo(0.9, 3);
        expect(out.F158.sky).toBeCloseTo(2.15, 3);
        expect(out.F062.spread).toBeCloseTo(2, 3);
        expect(out.F158.spread).toBeCloseTo(3, 3);
    });

    it("'low' gives each filter its own low percentile", () => {
        const out = measuredRanges({ low: 5, high: 99.5, skyFrom: 'low' }, ['F062', 'F158'], stats);
        expect(out.F062.sky).toBeCloseTo(1, 3);
        expect(out.F158.sky).toBeCloseTo(2, 3);
        expect(out.F062.spread).toBeCloseTo(2, 3);
        expect(out.F158.spread).toBeCloseTo(3, 3);
    });

    it('a filter with no histogram is absent, and out of the neutral level', () => {
        const filters = ['F062', 'F106'];
        const neutral = measuredRanges({ low: 5, high: 99.5, skyFrom: 'neutral' }, filters, stats);
        expect(Object.keys(neutral)).toEqual(['F062']);
        // Alone, A's median sits at its own level: the sky is its p5.
        expect(neutral.F062.sky).toBeCloseTo(1, 3);
    });

    it('a flat filter does not poison the neutral sky', () => {
        // Every percentile of C is 0, so its spread is 0: it keeps its low sky and stays out of t (0.15 from A, B).
        const flat: Histogram = { min: 0, max: 0, counts: [1000] };
        const out = measuredRanges(
            { low: 5, high: 99.5, skyFrom: 'neutral' },
            ['F062', 'F158', 'F213'],
            { ...stats, F213: flat },
        );
        expect(out.F062.sky).toBeCloseTo(0.9, 3);
        expect(out.F158.sky).toBeCloseTo(2.15, 3);
        expect(out.F213).toEqual({ sky: 0, spread: 0 });
    });
});
