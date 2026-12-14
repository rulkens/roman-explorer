import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { describe, expect, it } from 'vitest';
import type { LayerParams } from '../../src/@types/overlay/LayerParams';
import { anchorLayers } from '../../src/utils/display/anchorLayers';

// Two equal bins over asinh(v) in [0, 2]: percentile p sits at sinh(p / 50), so p5 = sinh(0.1), p50 = sinh(1) and
// p99.5 = sinh(1.99).
const histogram: Histogram = { min: 0, max: 2, counts: [1, 1] };

describe('anchorLayers', () => {
    it('anchors read measured ranges and ignore overrides and gains', () => {
        // F158 as mosaicDisplay draws it under a sky override and gain 1.3.
        const layers: LayerParams[] = [
            {
                filter: 'F158',
                group: 0,
                luminance: 0.4,
                sky: 1.2,
                spread: 9,
                gain: 1.3,
                measured: true,
                sigmas: [0.05, 0.02],
            },
        ];
        const [anchor] = anchorLayers(layers, { F158: histogram }, { low: 5, high: 99.5 }) ?? [];
        expect([anchor.group, anchor.luminance]).toEqual([0, 0.4]);
        expect(anchor.p50).toBeCloseTo(1.1752012, 6);
        expect(anchor.low).toBeCloseTo(0.1001668, 6);
        expect(anchor.spread).toBeCloseTo(3.4892524, 6);
        expect(anchor.sigma).toBe(0.05);
    });

    it('no anchors until every layer is measured', () => {
        const layer: LayerParams = {
            filter: 'F158',
            group: 0,
            luminance: 0,
            sky: 0,
            spread: 1,
            gain: 1,
            measured: true,
            sigmas: [],
        };
        const both = [layer, { ...layer, filter: 'F062', group: 1, measured: false }];
        expect(anchorLayers(both, { F158: histogram }, { low: 5, high: 99.5 })).toBeNull();
        expect(anchorLayers([], { F158: histogram }, { low: 5, high: 99.5 })).toBeNull();
    });
});
