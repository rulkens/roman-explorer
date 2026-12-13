import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { ResidentChunks } from '../../src/@types/levels/ResidentChunks';
import type { LevelSource } from '../../src/@types/levels/LevelSource';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import { fetchPreviewGrey } from '../../src/services/previewCache/previewCache';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { PROCESSING_RECIPE_INITIAL_STATE } from '../../src/store/processingRecipe/processingRecipe.constants';
import { selectionChanged } from '../../src/store/selection/actions';

// The stream is faked: it records the resident list it is handed, then "uploads" one chunk per coadd.
const stream = vi.hoisted(() => ({ handed: [] as string[][] }));
const selected = vi.hoisted(() => ({ cells: [] as unknown[] }));
vi.mock('../../src/services/previewCache/previewCache', () => ({ fetchPreviewGrey: vi.fn() }));
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () => selected.cells,
}));
vi.mock('../../src/store/mosaic/mosaicSaga/streamLevelsSaga', () => ({
    *streamLevelsSaga(scene: OverlayScene, resident: ResidentChunks) {
        stream.handed.push([...resident.ids]);
        resident.ids = scene.cells.flatMap(({ coadds }) =>
            coadds.map(({ ref }) => `${ref.fileSetName}/0/0_0`),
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
        filters: [{ filter: 'F129', program: 1, fileSetName: `c${i}_F129`, exposureTime: 100 }],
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
    const state = {
        selection: { current: { kind: 'skycells', names: [] } },
        skycells: { area: { status: 'ready' } },
        processingRecipe: PROCESSING_RECIPE_INITIAL_STATE,
        mosaic: MOSAIC_INITIAL_STATE,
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
                skyAdapter: { overlayHost: { readView: () => null } },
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
    return { task, select };
}

test('chunks dropped by a cleared overlay are fetched again; ones a previews-only scene kept are not', async () => {
    const { task, select } = start();
    await select(cellsOf(2));
    // 65 cells cap the plan, which clears the overlay and every texture with it.
    await select(cellsOf(65));
    await select(cellsOf(2));
    expect(stream.handed.at(-1)).toEqual([]);

    // 17 cells give previews only; setScene keeps the two streamed coadds' textures.
    await select(cellsOf(17));
    await select(cellsOf(2));
    expect(stream.handed.at(-1)).toEqual(['c0_F129/0/0_0', 'c1_F129/0/0_0']);
    task.cancel();
});
