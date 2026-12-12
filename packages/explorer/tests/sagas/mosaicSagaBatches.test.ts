import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { buildTile } from '../../src/services/buildTile/buildTile';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
import { selectionChanged } from '../../src/store/selection/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { RECIPE_INITIAL_STATE } from '../../src/store/recipe/recipe.constants';

vi.mock('../../src/services/buildTile/buildTile', () => ({ buildTile: vi.fn() }));
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () =>
        Array.from({ length: 25 }, (_, i) => ({
            name: `c${i}`,
            corners: [],
            filters: [{ filter: 'F129', program: 1, fileSetName: 'f' }],
        })),
}));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Tiles that finish while a batch is still going to Aladin must join the next batch, not vanish.
test('every built tile reaches Aladin even when tiles finish during a batch hand-off', async () => {
    vi.mocked(buildTile).mockImplementation(async (tile) => {
        await wait(3 + ((Number(tile.name.slice(1)) * 7) % 11));
        return { name: tile.name } as never;
    });
    const shown: string[] = [];
    const skyAdapter = {
        showMosaic: async (tiles: { name: string }[]) => {
            // Aladin takes its tiles at call time; a later push into the array is not seen.
            const names = tiles.map((tile) => tile.name);
            await wait(40);
            shown.push(...names);
        },
        clearMosaic: vi.fn(),
        setMosaicOpacity: vi.fn(),
    } as unknown as SkyAdapter;
    const state = {
        selection: { current: { kind: 'skycells', names: [] } },
        skycells: { area: { status: 'ready' } },
        color: { mix: null },
        recipe: RECIPE_INITIAL_STATE,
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

    channel.put(selectionChanged({ kind: 'skycells', names: [] }));
    await wait(600);

    expect(new Set(shown).size).toBe(25);
    task.cancel();
});
