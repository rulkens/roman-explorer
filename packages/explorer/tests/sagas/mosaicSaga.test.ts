import type { Action } from '@reduxjs/toolkit';
import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { LevelSource } from '../../src/@types/levels/LevelSource';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import type { OverlayView } from '../../src/@types/overlay/OverlayView';
import { buildsWatched } from '../../src/store/builds/actions';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { mosaicCapped, mosaicCleared } from '../../src/store/mosaic/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { MAX_MOSAIC_SKYCELLS } from '../../src/utils/mosaic/mosaic.constants';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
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
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () => selected.cells,
}));

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const VIEW: OverlayView = { centre: [10, 0], fovDeg: 1, rotationDeg: 0, size: [800, 600], dpr: 1 };
// A screen pixel of 1.25e-5 deg, finer than a manifest's 1e-4 deg level 0: the screen alone would want level 0.
const ZOOMED: OverlayView = { ...VIEW, fovDeg: 0.01 };
const manifestOf = (coadd: CoaddRef): LevelManifest =>
    ({
        coadd,
        corePx: 4800,
        chunkPx: 600,
        levels: 6,
        wcs: { crval: [9.95, 0.05], crpix: [2399.5, 2399.5], cd: [-1e-4, 0, 0, 1e-4] },
    }) as unknown as LevelManifest;

const cellsOf = (n: number, filters = ['F129'], hasPreview = false): Skycell[] =>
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
            hasPreview,
        })),
    }));

function start(cells: Skycell[], { mix = null as MixLayer[] | null, view = VIEW } = {}) {
    selected.cells = cells;
    const overlay = {
        setScene: vi.fn(),
        setDisplay: vi.fn(),
        uploadLevel: vi.fn(),
        evict: vi.fn(),
        clear: vi.fn(),
        setInspect: vi.fn(),
        subscribe: vi.fn(() => () => {}),
    } as unknown as MosaicOverlay;
    // Manifests never arrive: the stream waits on its first requests for the whole test.
    const never = () => new Promise(() => {});
    const levelSource = {
        manifest: vi.fn(never),
        edges: vi.fn(never),
        chunk: vi.fn(never),
    } as unknown as LevelSource;
    const state = {
        selection: { current: { kind: 'skycells', names: [] } },
        skycells: { area: { status: 'ready' } },
        processingRecipe: {
            ...PROCESSING_RECIPE_INITIAL_STATE,
            current: { ...PROCESSING_RECIPE_INITIAL_STATE.current, mix },
        },
        mosaic: MOSAIC_INITIAL_STATE,
        builds: {},
    };
    const actions: Action[] = [];
    const setStripes = vi.fn();
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            // As the store does: reduced, then seen by the sagas' takes.
            dispatch: (action: Action) => {
                actions.push(action);
                state.mosaic = mosaicSlice.reducer(state.mosaic, action);
                channel.put(action);
            },
            getState: () => state,
            context: {
                skycellCache: createSkycellCache(),
                skyAdapter: { overlayHost: { readView: () => view }, setStripes },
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
        actions,
        setStripes,
        select,
        putProcessingRecipe,
    };
}

/** The finest chunk level a selection of `n` skycells requests once every manifest, edge and chunk answers at once. */
async function finestRequested(n: number) {
    const { task, levelSource, select } = start(cellsOf(n, ['F129'], true), { view: ZOOMED });
    vi.mocked(levelSource.manifest).mockImplementation(async (coadd) => manifestOf(coadd));
    vi.mocked(levelSource.edges).mockResolvedValue({
        width: 0,
        height: 0,
        data: new Float32Array(),
    });
    vi.mocked(levelSource.chunk).mockImplementation(async (_, key) => ({
        key,
        width: 1,
        height: 1,
        gutter: 0,
        bits: new Uint16Array(1),
        mask: new Uint8Array(1),
    }));
    await select();
    for (let i = 0; i < 50; i++) await tick();
    task.cancel();
    const keys = vi.mocked(levelSource.chunk).mock.calls.map(([, key]) => key as ChunkKey);
    return Math.min(...keys.map((key) => key.level));
}

test('zoomed in, 16 skycells and 17 alike stream down to level 0; 257 cap', async () => {
    expect(await finestRequested(16)).toBe(0);
    expect(await finestRequested(17)).toBe(0);

    const capped = start(cellsOf(MAX_MOSAIC_SKYCELLS + 1));
    await capped.select();
    expect(capped.overlay.clear).toHaveBeenCalled();
    expect(capped.actions).toContainEqual(mosaicCapped());
    expect(capped.levelSource.manifest).not.toHaveBeenCalled();
    capped.task.cancel();
});

test('a render edit or colour pick calls setDisplay and fetches nothing', async () => {
    // Two filters: one colour group always balances to white, so only a pair shows a pick in the weights.
    const { channel, task, overlay, levelSource, select, putProcessingRecipe, state } = start(
        cellsOf(2, ['F129', 'F158']),
    );
    // A group with no measured layer weighs 0, so the pick shows in the weights only once the filters are measured.
    const measured = { min: 0, max: 2, counts: [1, 1] };
    state.mosaic = { ...state.mosaic, stats: { F106: measured, F129: measured, F158: measured } };
    await select();
    const manifests = vi.mocked(levelSource.manifest).mock.calls.length;
    vi.mocked(overlay.setScene).mockClear();
    vi.mocked(overlay.setDisplay).mockClear();

    channel.put(stepPatched({ kind: 'stretch', patch: { black: 0.1 } }));
    putProcessingRecipe(
        mixChanged([
            { filter: 'F106' },
            { filter: 'F129', color: [1, 0, 1] },
            { filter: 'F158', color: [1, 0, 0] },
        ]),
    );
    await tick();

    expect(overlay.setDisplay).toHaveBeenCalledTimes(2);
    const [[edited], [picked]] = vi.mocked(overlay.setDisplay).mock.calls;
    expect(picked.groupWeights[0]).not.toEqual(edited.groupWeights[0]);
    expect(overlay.setScene).not.toHaveBeenCalled();
    expect(levelSource.manifest).toHaveBeenCalledTimes(manifests);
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
    const { channel, task, levelSource, select } = start(cellsOf(1));
    vi.mocked(levelSource.manifest).mockRejectedValueOnce(new Error('404'));

    await select();
    expect(levelSource.manifest).toHaveBeenCalledTimes(1);

    channel.put(skycellsMerged({ cells: [], key: 'area' } as never));
    await tick();
    expect(levelSource.manifest).toHaveBeenCalledTimes(1);

    await select();
    expect(levelSource.manifest).toHaveBeenCalledTimes(2);
    task.cancel();
});

test('with nothing selected, or the selection cleared, no level is asked for and no build watched', async () => {
    const { task, levelSource, actions, select } = start([]);
    await select();
    expect(actions).toEqual([]);
    selected.cells = cellsOf(17);
    await select();
    selected.cells = [];
    vi.mocked(levelSource.manifest).mockClear();
    await select();
    expect(levelSource.manifest).not.toHaveBeenCalled();
    expect(actions.at(-1)).toEqual(mosaicCleared());
    expect(actions).toContainEqual(buildsWatched([]));
    task.cancel();
});

test('a capped scene watches nothing', async () => {
    const { task, actions, select } = start(cellsOf(MAX_MOSAIC_SKYCELLS + 1));
    await select();
    expect(actions).toContainEqual(buildsWatched([]));
    task.cancel();
});

// Prepare showed nothing over 16 tiles while it watched only the unpreviewed pairs.
test('a preview scene watches every pair it draws, previewed or not', async () => {
    const cells = [...cellsOf(16, ['F129'], true), cellsOf(17)[16]];
    const { task, actions, select } = start(cells);
    await select();
    const names = cells.map(({ name }) => `${name}_F129`).sort();
    expect(actions).toContainEqual(buildsWatched(names));
    task.cancel();
});

test('a big selection with no previews stripes every skycell, asks each manifest for finest 3 and watches them', async () => {
    const cells = cellsOf(17);
    const { task, levelSource, setStripes, actions, select } = start(cells);
    await select();
    expect(setStripes).toHaveBeenLastCalledWith(cells);
    expect(vi.mocked(levelSource.manifest).mock.calls[0][1]).toBe(3);
    const names = cells.map(({ name }) => `${name}_F129`).sort();
    expect(actions).toContainEqual(buildsWatched(names));
    task.cancel();
});

test('a striped skycell draws, unstriped, once one of its manifests lands', async () => {
    const cells = cellsOf(17);
    const { task, levelSource, setStripes, select } = start(cells);
    vi.mocked(levelSource.manifest).mockImplementation((coadd) =>
        coadd.fileSetName === 'c0_F129'
            ? Promise.resolve(manifestOf(coadd))
            : new Promise(() => {}),
    );
    await select();
    await tick();
    expect(setStripes).toHaveBeenLastCalledWith(cells.slice(1));
    task.cancel();
});

test('clearing the selection clears the stripes', async () => {
    const { task, setStripes, select } = start(cellsOf(17));
    await select();
    selected.cells = [];
    await select();
    expect(setStripes).toHaveBeenLastCalledWith([]);
    task.cancel();
});
