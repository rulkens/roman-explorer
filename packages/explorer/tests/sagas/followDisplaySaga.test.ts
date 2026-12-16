import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { followDisplaySaga } from '../../src/store/mosaic/mosaicSaga/followDisplaySaga';
import { stepPatched } from '../../src/store/processingRecipe/actions';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';

const action = stepPatched({ kind: 'stretch', patch: { exposure: 1 } });
// The reducer has already run when the saga sees the action, so the state holds the new value.
const state = {
    selection: { current: { kind: 'none' } },
    skycells: { area: { status: 'ready' } },
    processingRecipe: processingRecipeSlice.reducer(undefined, action),
    mosaic: MOSAIC_INITIAL_STATE,
};

function run(mosaicOverlay: MosaicOverlay | null) {
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            getState: () => state,
            context: { mosaicOverlay, skycellCache: createSkycellCache() },
        },
        followDisplaySaga,
    );
    channel.put(action);
    task.cancel();
    return task;
}

test("a display action pushes the store's display row to the overlay", () => {
    const setDisplay = vi.fn();
    run({ setDisplay } as unknown as MosaicOverlay);
    expect(setDisplay).toHaveBeenCalledWith(
        expect.objectContaining({ stretch: expect.objectContaining({ exposure: 1 }) }),
    );
});

test('without an overlay a display action does nothing', () => {
    expect(run(null).error()).toBeUndefined();
});
