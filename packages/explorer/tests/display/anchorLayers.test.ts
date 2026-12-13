import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { describe, expect, it } from 'vitest';
import type { LayerParams } from '../../src/@types/overlay/LayerParams';
import { anchorLayers } from '../../src/utils/display/anchorLayers';

// Two equal bins over asinh(v) in [0, 2]: percentile p sits at sinh(p / 50), so p5 = sinh(0.1), p50 = sinh(1) and
// p99.5 = sinh(1.99).
const histogram: Histogram = { min: 0, max: 2, counts: [1, 1] };

describe('anchorLayers', () => {
    it('anchors read measured ranges and ignore overrides and gains', () => {
        // F158 as mosaicDisplay draws it under a sky override and gain 1.3; F062 has no pooled stats yet.
        const layers: LayerParams[] = [
            {
                filter: 'F158',
                group: 0,
                sky: 1.2,
                spread: 9,
                gain: 1.3,
                measured: true,
                sigmas: [0.05, 0.02],
            },
            { filter: 'F062', group: 1, sky: 0, spread: 1, gain: 1, measured: false, sigmas: [] },
        ];
        const [anchor, ...rest] = anchorLayers(layers, { F158: histogram }, { low: 5, high: 99.5 });
        expect(rest).toEqual([]);
        expect(anchor.filter).toBe('F158');
        expect(anchor.group).toBe(0);
        expect(anchor.sky).toBeCloseTo(1.1752012, 6);
        expect(anchor.low).toBeCloseTo(0.1001668, 6);
        expect(anchor.high).toBeCloseTo(3.5894192, 6);
        // Level 0's σ over the measured range, 0.05 / (3.5894192 − 0.1001668).
        expect(anchor.stretchSigma).toBeCloseTo(0.0143297, 6);
    });
});
