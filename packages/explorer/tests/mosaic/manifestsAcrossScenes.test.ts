import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { runSaga, stdChannel } from 'redux-saga';
import type { Action } from '@reduxjs/toolkit';
import { expect, test, vi } from 'vitest';
import type { ProcessingRecipeState } from '../../src/@types/store/ProcessingRecipeState';
import type { MosaicState } from '../../src/@types/store/MosaicState';
import type { LevelSource } from '../../src/@types/levels/LevelSource';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import { fetchPreviewGrey } from '../../src/services/previewCache/previewCache';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { mixChanged } from '../../src/store/processingRecipe/actions';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';
import { selectionChanged } from '../../src/store/selection/actions';

const selected = vi.hoisted(() => ({ cells: [] as unknown[] }));
vi.mock('../../src/services/previewCache/previewCache', () => ({ fetchPreviewGrey: vi.fn() }));
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () => selected.cells,
}));

const VIEW: OverlayView = { centre: [10, 0], fovDeg: 1, rotationDeg: 0, size: [800, 600], dpr: 1 };
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const cellsOf = (names: string[]): Skycell[] =>
    names.map((name) => ({
        name,
        corners: [
            [10, 0],
            [10, 0.1],
            [9.9, 0.1],
            [9.9, 0],
        ],
        programs: [],
        filters: ['F129', 'F158'].map((filter) => ({
            filter,
            program: 1,
            fileSetName: `${name}_${filter}`,
            exposureTime: 100,
        })),
    }));

function start() {
    vi.mocked(fetchPreviewGrey).mockResolvedValue({
        width: 1,
        height: 1,
        data: new Float32Array([0.5]),
        sky: 0.5,
    });
    const overlay = {
        setScene: vi.fn(),
        setDisplay: vi.fn(),
        uploadPreview: vi.fn(),
        clear: vi.fn(),
    };
    const mix: MixLayer[] = [{ filter: 'F129' }, { filter: 'F158' }];
    const state: {
        processingRecipe: ProcessingRecipeState;
        mosaic: MosaicState;
        [key: string]: unknown;
    } = {
        selection: { current: { kind: 'skycells', names: [] } },
        skycells: { area: { status: 'ready' } },
        processingRecipe: {
            ...PROCESSING_RECIPE_INITIAL_STATE,
            current: { ...PROCESSING_RECIPE_INITIAL_STATE.current, mix },
        },
        mosaic: MOSAIC_INITIAL_STATE,
    };
    // The real stream: a manifest arrives for every coadd asked, its chunks and edges fail.
    const levelSource = {
        manifest: async (coadd: CoaddRef) =>
            ({
                coadd,
                corePx: 4800,
                chunkPx: 600,
                levels: 6,
                wcs: { crval: [10, 0], crpix: [2399.5, 2399.5], cd: [-1e-4, 0, 0, 1e-4] },
            }) as unknown as LevelManifest,
    } as unknown as LevelSource;
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: (action: Action) => {
                state.mosaic = mosaicSlice.reducer(state.mosaic, action as never);
            },
            getState: () => state,
            context: {
                skycellCache: createSkycellCache(),
                skyAdapter: { overlayHost: { readView: () => VIEW } },
                mosaicOverlay: overlay as unknown as MosaicOverlay,
                levelSource,
            },
        },
        mosaicSaga,
    );
    let since = 0;
    const mark = () => (since = vi.mocked(overlay.setScene).mock.calls.length);
    const select = async (names: string[]) => {
        mark();
        selected.cells = cellsOf(names);
        channel.put(selectionChanged({ kind: 'skycells', names: [] }));
        await tick();
    };
    const toggle = async (filters: string[]) => {
        mark();
        const action = mixChanged(filters.map((filter) => ({ filter })));
        state.processingRecipe = processingRecipeSlice.reducer(state.processingRecipe, action);
        channel.put(action);
        await tick();
    };
    // The scene a run starts with: later setScenes carry the manifests the run fetches.
    const firstScene = () => vi.mocked(overlay.setScene).mock.calls[since][0] as OverlayScene;
    const manifestsShown = () =>
        firstScene().cells.flatMap(({ coadds }) =>
            coadds.map(({ ref, manifest }) => [ref.fileSetName, manifest !== null]),
        );
    return { task, select, toggle, manifestsShown };
}

test('a filter toggled off and on keeps its manifest while the area stays', async () => {
    const { task, select, toggle, manifestsShown } = start();
    await select(['c0']);
    await toggle(['F129']);
    expect(manifestsShown()).toEqual([['c0_F129', true]]);
    await toggle(['F129', 'F158']);
    expect(manifestsShown()).toEqual([
        ['c0_F129', true],
        ['c0_F158', true],
    ]);
    task.cancel();
});

test('an area change drops the manifests of the area it leaves', async () => {
    const { task, select, toggle, manifestsShown } = start();
    await select(['c0']);
    await toggle(['F129']);
    await select(['c1']);
    expect(manifestsShown()).toEqual([['c1_F129', false]]);
    await select(['c0']);
    expect(manifestsShown()).toEqual([['c0_F129', false]]);
    task.cancel();
});
