import { describe, expect, it } from 'vitest';
import { curveSamples } from '../../src/utils/display/curveSamples';

const BENT = [0, 0.35, 0.6, 0.8, 1];

describe('curveSamples', () => {
    it('passes through every knot', () => {
        const samples = curveSamples(BENT, 12);
        BENT.forEach((y, k) => expect(samples[k * 12][1]).toBeCloseTo(y, 12));
    });

    it('matches the GPU case between knots (L 0.625 -> 0.703125, finishCheck)', () => {
        const mid = curveSamples(BENT, 2)[5]; // segment 2, t 1/2
        expect(mid[0]).toBeCloseTo(0.625, 12);
        expect(mid[1]).toBeCloseTo(0.703125, 12);
    });
});
