import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { buildTile } from '../../src/services/buildTile/buildTile';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
import { selectionChanged } from '../../src/store/selection/actions';
import { skycellsMerged } from '../../src/store/skycells/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { stepPatched } from '../../src/store/recipe/actions';
import { recipeSlice } from '../../src/store/recipe/recipeSlice';

vi.mock('../../src/services/buildTile/buildTile', () => ({ buildTile: vi.fn() }));
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () => [
        {
            name: 'c1',
            corners: [],
            filters: [{ filter: 'F129', program: 1, fileSetName: 'f' }],
        },
    ],
}));

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function start() {
    const showMosaic = vi.fn();
    const skyAdapter = {
        showMosaic,
        clearMosaic: vi.fn(),
        setMosaicOpacity: vi.fn(),
    } as unknown as SkyAdapter;
    const state = {
        selection: { current: { kind: 'skycells', names: ['c1'] } },
        skycells: { area: { status: 'ready' } },
        color: { mix: null },
        recipe: recipeSlice.reducer(
            undefined,
            stepPatched({ kind: 'display', patch: { opacity: 1 } }),
        ),
        mosaic: MOSAIC_INITIAL_STATE,
    };
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: () => {},
            getState: () => state,
            context: { skyAdapter, skycellCache: createSkycellCache() },
        },
        mosaicSaga,
    );
    return { channel, task, showMosaic };
}

test('a run that left tiles failed is retried when the same selection is made again, not on a cache merge', async () => {
    const built = vi.mocked(buildTile);
    built.mockRejectedValueOnce(new Error('404')).mockResolvedValue({ name: 'c1' } as never);
    const { channel, task, showMosaic } = start();

    channel.put(selectionChanged({ kind: 'skycells', names: ['c1'] }));
    await tick();
    expect(built).toHaveBeenCalledTimes(1);

    channel.put(skycellsMerged({ cells: [], key: 'area' } as never));
    await tick();
    expect(built).toHaveBeenCalledTimes(1);

    channel.put(selectionChanged({ kind: 'skycells', names: ['c1'] }));
    await tick();
    expect(built).toHaveBeenCalledTimes(2);
    expect(showMosaic).toHaveBeenLastCalledWith([{ name: 'c1' }], 1);
    task.cancel();
});
