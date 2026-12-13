import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import { runSaga, stdChannel } from 'redux-saga';
import type { Action } from '@reduxjs/toolkit';
import { expect, test, vi } from 'vitest';
import type { RecipeState } from '../../src/@types/store/RecipeState';
import type { MosaicState } from '../../src/@types/store/MosaicState';
import type { KnownManifests } from '../../src/@types/levels/KnownManifests';
import type { LevelSource } from '../../src/@types/levels/LevelSource';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../src/@types/overlay/OverlayScene';
import { fetchPreviewGrey } from '../../src/services/previewCache/previewCache';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { mosaicSaga } from '../../src/store/mosaic/mosaicSaga';
import { mosaicSlice } from '../../src/store/mosaic/mosaicSlice';
import { mixChanged } from '../../src/store/recipe/actions';
import { RECIPE_INITIAL_STATE } from '../../src/store/recipe/recipe.constants';
import { recipeSlice } from '../../src/store/recipe/recipeSlice';
import { selectionChanged } from '../../src/store/selection/actions';

// The stream is faked: it "receives" a manifest for every coadd of its scene, as a finished run would.
const selected = vi.hoisted(() => ({ cells: [] as unknown[] }));
vi.mock('../../src/services/previewCache/previewCache', () => ({ fetchPreviewGrey: vi.fn() }));
vi.mock('../../src/utils/selection/resolveSelection', () => ({
    resolveSelection: () => selected.cells,
}));
vi.mock('../../src/store/mosaic/mosaicSaga/streamLevelsSaga', () => ({
    *streamLevelsSaga(scene: OverlayScene, _resident: unknown, known: KnownManifests) {
        for (const { coadds } of scene.cells)
            for (const { ref } of coadds)
                known.byFileSet[ref.fileSetName] = {
                    coadd: ref,
                } as unknown as LevelManifest;
    },
}));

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
    const state: { recipe: RecipeState; mosaic: MosaicState; [key: string]: unknown } = {
        selection: { current: { kind: 'skycells', names: [] } },
        skycells: { area: { status: 'ready' } },
        recipe: { ...RECIPE_INITIAL_STATE, current: { ...RECIPE_INITIAL_STATE.current, mix } },
        mosaic: MOSAIC_INITIAL_STATE,
    };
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
                skyAdapter: { overlayHost: { readView: () => null } },
                mosaicOverlay: overlay as unknown as MosaicOverlay,
                levelSource: {} as LevelSource,
            },
        },
        mosaicSaga,
    );
    const select = async (names: string[]) => {
        selected.cells = cellsOf(names);
        channel.put(selectionChanged({ kind: 'skycells', names: [] }));
        await tick();
    };
    const toggle = async (filters: string[]) => {
        const action = mixChanged(filters.map((filter) => ({ filter })));
        state.recipe = recipeSlice.reducer(state.recipe, action);
        channel.put(action);
        await tick();
    };
    const lastScene = () => vi.mocked(overlay.setScene).mock.calls.at(-1)![0] as OverlayScene;
    const manifestsShown = () =>
        lastScene().cells.flatMap(({ coadds }) =>
            coadds.map(({ ref, manifest }) => [ref.fileSetName, manifest !== null]),
        );
    return { task, select, toggle, manifestsShown };
}

test('a mix toggle over the same area keeps the retained coadds manifests in the scene', async () => {
    const { task, select, toggle, manifestsShown } = start();
    await select(['c0']);
    await toggle(['F129']);
    expect(manifestsShown()).toEqual([['c0_F129', true]]);
    task.cancel();
});

test('an area change drops the manifests', async () => {
    const { task, select, manifestsShown } = start();
    await select(['c0']);
    await select(['c1']);
    expect(manifestsShown()).toEqual([
        ['c1_F129', false],
        ['c1_F158', false],
    ]);
    task.cancel();
});
