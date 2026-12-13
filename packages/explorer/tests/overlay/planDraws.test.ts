import { describe, expect, it } from 'vitest';
import type { LayerParams } from '../../src/@types/overlay/LayerParams';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import { planDraws } from '../../src/services/mosaicOverlay/utils/planDraws';

const FILTERS = ['F062', 'F106', 'F158'];
const scene: OverlayScene = {
    cells: ['a', 'b'].map((name) => ({
        name,
        corners: [],
        coadds: FILTERS.map((filter) => ({
            filter,
            ref: { program: 1, fileSetName: `${name}_${filter}` },
            manifest: null,
        })),
    })),
};
const view: OverlayView = { centre: [0, 0], fovDeg: 1, rotationDeg: 0, size: [4, 4], dpr: 1 };
const layer = (filter: string, group: LayerParams['group']): LayerParams => ({
    filter,
    group,
    sky: 0,
    spread: 1,
    gain: 1,
    measured: false,
    sigmas: [],
});

describe('planDraws', () => {
    it("lands every drawn source in its layer's group pass", () => {
        const layers = [layer('F062', 0), layer('F106', 0), layer('F158', 1)];
        const { groups } = planDraws(scene, view, layers, 2, () => true);
        expect(groups.map((g) => g.map((s) => s.id))).toEqual([
            ['a|F062', 'a|F106', 'b|F062', 'b|F106'],
            ['a|F158', 'b|F158'],
        ]);
    });

    it('luminance sources land in the luminance pass', () => {
        const layers = [layer('F062', 0), layer('F106', 'luminance'), layer('F158', 1)];
        const { groups, luminance } = planDraws(scene, view, layers, 2, () => true);
        expect(groups.map((g) => g.map((s) => s.id))).toEqual([
            ['a|F062', 'b|F062'],
            ['a|F158', 'b|F158'],
        ]);
        expect(luminance.map((s) => s.id)).toEqual(['a|F106', 'b|F106']);
    });
});
