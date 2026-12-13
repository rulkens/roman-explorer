import type { Action } from '@reduxjs/toolkit';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { LevelSource } from '../../src/@types/levels/LevelSource';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import { buildsWatched } from '../../src/store/builds/actions';
import { fetchPreviewGrey } from '../../src/services/previewCache/previewCache';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { mosaicCapped, mosaicReady } from '../../src/store/mosaic/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
import { PREVIEW_CONCURRENCY } from '../../src/store/mosaic/mosaicSaga.constants';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import {
    mixChanged,
    processingRecipeChosen,
    stepPatched,
} from '../../src/store/processingRecipe/actions';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';
import { selectionChanged } from '../../src/store/selection/actions';
import { skycellsMerged } from '../../src/store/skycells/actions';

const selected = vi.hoisted(() => ({ cells: [] as unknown[] }));
vi.mock('../../src/services/previewCache/previewCache', () => ({ fetchPreviewGrey: vi.fn() }));
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () => selected.cells,
}));

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const GREY = { width: 1, height: 1, data: new Float32Array([0.5]), sky: 0.5 };
const VIEW: OverlayView = { centre: [10, 0], fovDeg: 1, rotationDeg: 0, size: [800, 600], dpr: 1 };

const cellsOf = (n: number, filters = ['F129']): Skycell[] =>
    Array.from({ length: n }, (_, i) => ({
        name: `c${i}`,
        corners: [
            [10, 0],
            [10, 0.1],
            [9.9, 0.1],
            [9.9, 0],
        ],
        programs: [],
        filters: filters.map((filter) => ({
            filter,
            program: 1,
            fileSetName: `c${i}_${filter}`,
            exposureTime: 100,
        })),
    }));

function start(cells: Skycell[], { floats = true, mix = null as MixLayer[] | null } = {}) {
    selected.cells = cells;
    vi.mocked(fetchPreviewGrey).mockReset().mockResolvedValue(GREY);
    const overlay = {
        setScene: vi.fn(),
        setDisplay: vi.fn(),
        uploadPreview: vi.fn(),
        uploadLevel: vi.fn(),
        evict: vi.fn(),
        clear: vi.fn(),
    } as unknown as MosaicOverlay;
    // Manifests never arrive: the stream waits on its first requests for the whole test.
    const levelSource = floats
        ? ({ manifest: vi.fn(() => new Promise(() => {})) } as unknown as LevelSource)
        : null;
    const state = {
        selection: { current: { kind: 'skycells', names: [] } },
        skycells: { area: { status: 'ready' } },
        processingRecipe: {
            ...PROCESSING_RECIPE_INITIAL_STATE,
            current: { ...PROCESSING_RECIPE_INITIAL_STATE.current, mix },
        },
        mosaic: MOSAIC_INITIAL_STATE,
    };
    const dispatched: string[] = [];
    const actions: Action[] = [];
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: (action: Action) => {
                dispatched.push(action.type);
                actions.push(action);
                state.mosaic = mosaicSlice.reducer(state.mosaic, action);
            },
            getState: () => state,
            context: {
                skycellCache: createSkycellCache(),
                skyAdapter: { overlayHost: { readView: () => VIEW } },
                mosaicOverlay: overlay,
                levelSource,
            },
        },
        mosaicSaga,
    );
    const select = async () => {
        channel.put(selectionChanged({ kind: 'skycells', names: [] }));
        await tick();
    };
    // A processing recipe action as the store sees it: reduced first, then taken by the sagas.
    const putProcessingRecipe = (action: Action) => {
        state.processingRecipe = processingRecipeSlice.reducer(state.processingRecipe, action);
        channel.put(action);
    };
    return {
        channel,
        task,
        overlay,
        levelSource,
        state,
        dispatched,
        actions,
        select,
        putProcessingRecipe,
    };
}

test('16 skycells stream floats after their previews; 17 give previews only; 65 cap', async () => {
    const sixteen = start(cellsOf(16));
    await sixteen.select();
    expect(sixteen.overlay.uploadPreview).toHaveBeenCalledTimes(16);
    expect(sixteen.levelSource!.manifest).toHaveBeenCalled();
    sixteen.task.cancel();

    const seventeen = start(cellsOf(17));
    await seventeen.select();
    expect(seventeen.overlay.uploadPreview).toHaveBeenCalledTimes(17);
    expect(seventeen.levelSource!.manifest).not.toHaveBeenCalled();
    expect(seventeen.dispatched).toContain(mosaicReady.type);
    seventeen.task.cancel();

    const capped = start(cellsOf(65));
    await capped.select();
    expect(capped.overlay.clear).toHaveBeenCalled();
    expect(capped.dispatched).toContain(mosaicCapped.type);
    expect(fetchPreviewGrey).not.toHaveBeenCalled();
    capped.task.cancel();
});

test('a render edit or colour pick calls setDisplay and fetches nothing', async () => {
    const { channel, task, overlay, levelSource, select, putProcessingRecipe } = start(cellsOf(2));
    await select();
    const manifests = vi.mocked(levelSource!.manifest).mock.calls.length;
    vi.mocked(fetchPreviewGrey).mockClear();
    vi.mocked(overlay.setScene).mockClear();
    vi.mocked(overlay.setDisplay).mockClear();

    channel.put(stepPatched({ kind: 'stretch', patch: { black: 0.1 } }));
    putProcessingRecipe(mixChanged([{ filter: 'F129', color: [1, 0, 1] }]));
    await tick();

    expect(overlay.setDisplay).toHaveBeenCalledTimes(2);
    const [[edited], [picked]] = vi.mocked(overlay.setDisplay).mock.calls;
    expect(picked.groupWeights[0]).not.toEqual(edited.groupWeights[0]);
    expect(overlay.setScene).not.toHaveBeenCalled();
    expect(fetchPreviewGrey).not.toHaveBeenCalled();
    expect(levelSource!.manifest).toHaveBeenCalledTimes(manifests);
    task.cancel();
});

test('a mix change restarts the plan, a colour pick does not', async () => {
    const mix: MixLayer[] = [{ filter: 'F129' }];
    const { task, overlay, select, putProcessingRecipe } = start(cellsOf(1, ['F129', 'F158']), {
        mix,
    });
    await select();
    const coaddsShown = () =>
        (vi.mocked(overlay.setScene).mock.calls.at(-1)![0] as OverlayScene).cells[0].coadds.length;
    expect(coaddsShown()).toBe(1);

    putProcessingRecipe(mixChanged([{ filter: 'F129', color: [0, 1, 0] }]));
    await tick();
    expect(overlay.setScene).toHaveBeenCalledTimes(1);

    putProcessingRecipe(mixChanged([{ filter: 'F129' }, { filter: 'F158' }]));
    await tick();
    expect(overlay.setScene).toHaveBeenCalledTimes(2);
    expect(coaddsShown()).toBe(2);
    task.cancel();
});

test('choosing a processing recipe with other filters re-plans the mosaic', async () => {
    const every = ['F062', 'F087', 'F106', 'F129', 'F146', 'F158', 'F184', 'F213'];
    const { task, overlay, select, putProcessingRecipe } = start(cellsOf(1, every));
    await select();
    const filtersShown = () =>
        (vi.mocked(overlay.setScene).mock.calls.at(-1)![0] as OverlayScene).cells[0].coadds.map(
            (c) => c.filter,
        );
    expect(filtersShown()).toEqual(['F106', 'F129', 'F158']);

    putProcessingRecipe(processingRecipeChosen('nasa-galactic-centre'));
    await tick();
    expect(overlay.setScene).toHaveBeenCalledTimes(2);
    expect(filtersShown()).toEqual(['F062', 'F106', 'F158', 'F184', 'F213']);
    task.cancel();
});

test('Retry restarts an unchanged plan that left tiles failed, a cache merge does not', async () => {
    const { channel, task, overlay, select } = start(cellsOf(1), { floats: false });
    vi.mocked(fetchPreviewGrey).mockRejectedValueOnce(new Error('404'));

    await select();
    expect(fetchPreviewGrey).toHaveBeenCalledTimes(1);

    channel.put(skycellsMerged({ cells: [], key: 'area' } as never));
    await tick();
    expect(fetchPreviewGrey).toHaveBeenCalledTimes(1);

    await select();
    expect(fetchPreviewGrey).toHaveBeenCalledTimes(2);
    expect(overlay.uploadPreview).toHaveBeenCalledWith('c0', 'F129', GREY);
    task.cancel();
});

test('previews fetch and decode at most PREVIEW_CONCURRENCY at a time, and all of them land', async () => {
    const { overlay, task, select } = start(cellsOf(20, ['F129', 'F158']));
    const live = { now: 0, peak: 0 };
    vi.mocked(fetchPreviewGrey).mockImplementation(async () => {
        live.peak = Math.max(live.peak, ++live.now);
        await tick();
        live.now -= 1;
        return GREY;
    });
    await select();
    for (let i = 0; i < 40 && vi.mocked(overlay.uploadPreview).mock.calls.length < 40; i++)
        await tick();
    expect(live.peak).toBe(PREVIEW_CONCURRENCY);
    expect(overlay.uploadPreview).toHaveBeenCalledTimes(40);
    task.cancel();
});

test('a previews-only scene watches nothing', async () => {
    const { task, actions, select } = start(cellsOf(17));
    await select();
    expect(actions).toContainEqual(buildsWatched([]));
    task.cancel();
});
