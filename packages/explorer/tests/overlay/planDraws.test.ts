import { describe, expect, it } from 'vitest';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { LayerParams } from '../../src/@types/overlay/LayerParams';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import { planDraws } from '../../src/services/mosaicOverlay/utils/planDraws';

const FILTERS = ['F062', 'F106', 'F158'];
// A 0.48° core centred in a 1° view: every chunk of every level is on screen, level 5 one chunk.
const manifestOf = (fileSetName: string): LevelManifest =>
    ({
        coadd: { program: 1, fileSetName },
        corePx: 4800,
        chunkPx: 600,
        levels: 6,
        wcs: { crval: [0, 0], crpix: [2399.5, 2399.5], cd: [-1e-4, 0, 0, 1e-4] },
    }) as unknown as LevelManifest;
const scene: OverlayScene = {
    cells: ['a', 'b'].map((name) => ({
        name,
        corners: [],
        coadds: FILTERS.map((filter) => ({
            filter,
            ref: { program: 1, fileSetName: `${name}_${filter}` },
            manifest: manifestOf(`${name}_${filter}`),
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
    measured: true,
    sigmas: [],
});
const coarsest = (id: string) => id.endsWith('/5/0_0');

describe('planDraws', () => {
    it("lands every drawn source in its layer's group pass", () => {
        const layers = [layer('F062', 0), layer('F106', 0), layer('F158', 1)];
        const { groups } = planDraws(scene, view, layers, 2, coarsest);
        expect(groups.map((g) => g.map((s) => s.id))).toEqual([
            ['a_F062/5/0_0', 'a_F106/5/0_0', 'b_F062/5/0_0', 'b_F106/5/0_0'],
            ['a_F158/5/0_0', 'b_F158/5/0_0'],
        ]);
    });

    it('luminance sources land in the luminance pass', () => {
        const layers = [layer('F062', 0), layer('F106', 'luminance'), layer('F158', 1)];
        const { groups, luminance } = planDraws(scene, view, layers, 2, coarsest);
        expect(groups.map((g) => g.map((s) => s.id))).toEqual([
            ['a_F062/5/0_0', 'b_F062/5/0_0'],
            ['a_F158/5/0_0', 'b_F158/5/0_0'],
        ]);
        expect(luminance.map((s) => s.id)).toEqual(['a_F106/5/0_0', 'b_F106/5/0_0']);
    });

    it('planDraws draws nothing for a layer whose visible chunks are not all resident', () => {
        // b's level 0 has 64 chunks on screen and one resident, and no coarser level at all.
        const resident = new Set(['a_F062/5/0_0', 'b_F062/0/0_0']);
        const { groups } = planDraws(scene, view, [layer('F062', 0)], 1, (id) => resident.has(id));
        expect(groups.map((g) => g.map((s) => s.id))).toEqual([['a_F062/5/0_0']]);
    });
});
