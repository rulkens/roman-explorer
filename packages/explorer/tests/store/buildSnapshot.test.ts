import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { describe, expect, it } from 'vitest';
import type { MosaicDisplay } from '../../src/@types/mosaic/display/MosaicDisplay';
import type { ExportEstimate } from '../../src/@types/mosaic/export/estimate/ExportEstimate';
import type { SnapshotSources } from '../../src/@types/store/snapshot/SnapshotSources';
import { buildSnapshot } from '../../src/store/debug/snapshotSaga/utils/buildSnapshot';
import { LAYERS_INITIAL_STATE } from '../../src/store/layers/layers.constants';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { cell } from '../selection/areaPanel.helpers';

const preset = PROCESSING_RECIPE_INITIAL_STATE.current;
const mine: ProcessingRecipe = { ...preset, id: 'mine', name: 'Mine' };

function sources(overrides: Partial<SnapshotSources> = {}): SnapshotSources {
    return {
        when: '2026-12-16T12:00:00.000Z',
        view: { centre: [10, 20], fovDeg: 0.5, rotationDeg: 3, size: [1728, 1000], dpr: 2 },
        selection: { kind: 'skycells', names: ['a', 'b'] },
        skycells: [cell('a', { F062: 1, F158: 1 }), cell('b', { F158: 1 })],
        recipe: preset,
        source: preset,
        saved: {},
        modified: false,
        mix: [{ filter: 'F062' }, { filter: 'F158' }],
        display: {} as MosaicDisplay,
        layers: LAYERS_INITIAL_STATE,
        request: { level: 1, format: 'tiffSet', skipped: ['F062'] },
        estimate: null,
        delivery: 'picked',
        mosaic: { ...MOSAIC_INITIAL_STATE, status: 'ready', done: 3, total: 3 },
        ...overrides,
    };
}

describe('buildSnapshot', () => {
    it('writes the camera as plain JSON arrays, whatever array the overlay hands it', () => {
        const view = {
            centre: Float64Array.of(10, 20),
            fovDeg: 0.5,
            rotationDeg: 3,
            size: Float64Array.of(1728, 1000),
            dpr: 2,
        } as unknown as SnapshotSources['view'];
        const { camera } = JSON.parse(JSON.stringify(buildSnapshot(sources({ view }))));
        expect(camera).toEqual({
            centre: [10, 20],
            fovDeg: 0.5,
            rotationDeg: 3,
            size: [1728, 1000],
            dpr: 2,
        });
    });

    it('resolves the selection to skycell names and coadd fileSetNames by filter', () => {
        const { selection } = buildSnapshot(sources());
        expect(selection.skycells).toEqual(['a', 'b']);
        expect(selection.coadds).toEqual({ F062: ['a_F062'], F158: ['a_F158', 'b_F158'] });
    });

    it('names where the recipe came from: a preset, a saved one, or one since deleted', () => {
        const kindOf = (overrides: Partial<SnapshotSources>) =>
            buildSnapshot(sources(overrides)).recipe.source;
        expect(kindOf({})).toEqual({ id: preset.id, kind: 'preset' });
        expect(kindOf({ recipe: mine, source: mine, saved: { mine } })).toEqual({
            id: 'mine',
            kind: 'saved',
        });
        expect(kindOf({ recipe: mine, source: undefined })).toEqual({
            id: 'mine',
            kind: 'deleted',
        });
    });

    it('exports the mix filters the request does not skip, with the files the estimate plans', () => {
        const estimate = {
            plan: { baseName: 'roman_10.0000_+20.0000_L1' },
            files: [
                { name: 'x_F158.tif', size: 10, fixed: [] },
                { name: 'x_rgb.tif', size: 30, fixed: [] },
            ],
            total: 40,
            problem: null,
        } as unknown as ExportEstimate;
        const snapshot = buildSnapshot(sources({ estimate }));
        expect(snapshot.export.filters).toEqual(['F158']);
        expect(snapshot.export.estimate).toEqual({
            baseName: 'roman_10.0000_+20.0000_L1',
            files: [
                { name: 'x_F158.tif', size: 10 },
                { name: 'x_rgb.tif', size: 30 },
            ],
            total: 40,
            problem: null,
        });
        expect(buildSnapshot(sources()).export.estimate).toBeNull();
    });

    it('gives the cold build level of the plan, null past the mosaic cap', () => {
        expect(buildSnapshot(sources()).mosaic.coldBuildLevel).toBe(0);
        const many = Array.from({ length: 257 }, (_, i) => cell(`c${i}`, { F158: 1 }));
        expect(buildSnapshot(sources({ skycells: many })).mosaic.coldBuildLevel).toBeNull();
    });
});
