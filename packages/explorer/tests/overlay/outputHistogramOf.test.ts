import { describe, expect, it } from 'vitest';
import { outputHistogramOf } from '../../src/services/mosaicOverlay/utils/outputHistogramOf';

describe('outputHistogramOf', () => {
    it('splits the words into channels, totals and shares', () => {
        const words = new Array<number>(770).fill(0);
        words[0] = 2;
        words[128] = 5;
        words[255] = 3;
        words[256] = 4;
        words[256 + 200] = 6;
        words[512 + 10] = 10;
        words[768] = 4;
        words[769] = 3;
        const histogram = outputHistogramOf(words);
        expect(histogram.total).toBe(10);
        expect(histogram.bins.red[128]).toBe(5);
        expect(histogram.bins.green[200]).toBe(6);
        expect(histogram.bins.blue[10]).toBe(10);
        expect(histogram.bins.red[255]).toBe(3);
        expect(histogram.clip).toEqual({ shadows: 0.4, highlights: 0.3 });
    });

    it('of no pixels has zero shares', () => {
        const histogram = outputHistogramOf(new Array<number>(770).fill(0));
        expect(histogram.total).toBe(0);
        expect(Number.isNaN(histogram.clip.shadows)).toBe(false);
        expect(Number.isNaN(histogram.clip.highlights)).toBe(false);
        expect(histogram.clip).toEqual({ shadows: 0, highlights: 0 });
    });
});
