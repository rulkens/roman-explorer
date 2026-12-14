import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { ResidentChunks } from '../../src/@types/levels/ResidentChunks';
import type { LevelSource } from '../../src/@types/levels/LevelSource';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { chunkKeyOf } from '../../src/utils/levels/chunkKeyOf';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { selectionChanged } from '../../src/store/selection/actions';

// Every pair is previewed, so 17 tiles still draw. The stream is faked: it records the resident list it is handed, then "uploads" a level-0 and a level-3 chunk per coadd.
const stream = vi.hoisted(() => ({ handed: [] as string[][] }));
const selected = vi.hoisted(() => ({ cells: [] as unknown[] }));
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () => selected.cells,
}));
vi.mock('../../src/store/mosaic/mosaicSaga/streamLevelsSaga', () => ({
    *streamLevelsSaga(scene: OverlayScene, resident: ResidentChunks) {
        stream.handed.push([...resident.ids]);
        resident.ids = scene.cells.flatMap(({ coadds }) =>
            coadds.flatMap(({ ref }) => [`${ref.fileSetName}/0/0_0`, `${ref.fileSetName}/3/0_0`]),
        );
    },
}));

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const cellsOf = (n: number): Skycell[] =>
    Array.from({ length: n }, (_, i) => ({
        name: `c${i}`,
        corners: [
            [10, 0],
            [10, 0.1],
            [9.9, 0.1],
            [9.9, 0],
        ],
        programs: [],
        filters: [
            {
                filter: 'F129',
                program: 1,
                fileSetName: `c${i}_F129`,
                exposureTime: 100,
                hasPreview: true,
            },
        ],
    }));

function start() {
    const overlay = {
        setScene: vi.fn(),
        setDisplay: vi.fn(),
        clear: vi.fn(),
        evict: vi.fn(),
        setInspect: vi.fn(),
        subscribe: vi.fn(() => () => {}),
    };
    const state = {
        selection: { current: { kind: 'skycells', names: [] } },
        skycells: { area: { status: 'ready' } },
        processingRecipe: PROCESSING_RECIPE_INITIAL_STATE,
        mosaic: MOSAIC_INITIAL_STATE,
        builds: {},
    };
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: (action: never) => {
                state.mosaic = mosaicSlice.reducer(state.mosaic, action);
            },
            getState: () => state,
            context: {
                skycellCache: createSkycellCache(),
                skyAdapter: {
                    overlayHost: { readView: () => ({ centre: [0, 0] }) },
                    setStripes: () => {},
                },
                mosaicOverlay: overlay as unknown as MosaicOverlay,
                levelSource: {} as LevelSource,
            },
        },
        mosaicSaga,
    );
    const select = async (cells: Skycell[]) => {
        selected.cells = cells;
        channel.put(selectionChanged({ kind: 'skycells', names: [] }));
        await tick();
    };
    return { task, select, overlay };
}

test('chunks dropped by a cleared overlay are fetched again; ones a larger scene kept are not', async () => {
    const { task, select } = start();
    await select(cellsOf(2));
    // 257 cells cap the plan, which clears the overlay and every texture with it.
    await select(cellsOf(257));
    await select(cellsOf(2));
    expect(stream.handed.at(-1)).toEqual([]);

    // 3 cells hold the first two, so setScene keeps their coadds' textures.
    await select(cellsOf(3));
    await select(cellsOf(2));
    expect(stream.handed.at(-1)).toEqual([
        'c0_F129/0/0_0',
        'c0_F129/3/0_0',
        'c1_F129/0/0_0',
        'c1_F129/3/0_0',
    ]);
    task.cancel();
});

test('growing from 16 to 17 tiles evicts the chunks finer than level 3 and keeps the rest', async () => {
    const { task, select, overlay } = start();
    await select(cellsOf(16));
    expect(overlay.evict).not.toHaveBeenCalled();
    await select(cellsOf(17));
    const fine = Array.from({ length: 16 }, (_, i) => `c${i}_F129/0/0_0`);
    const coarse = Array.from({ length: 16 }, (_, i) => `c${i}_F129/3/0_0`);
    expect(stream.handed.at(-1)).toEqual(coarse);
    expect(overlay.evict).toHaveBeenCalledWith(fine.map(chunkKeyOf));
    task.cancel();
});
