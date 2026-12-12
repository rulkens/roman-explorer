import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { opacityChanged } from '../../src/store/color/actions';
import { followDisplaySaga } from '../../src/store/mosaic/mosaicSaga/followDisplaySaga';

test("a display action pushes the store's display settings to the sky", () => {
    const setMosaicOpacity = vi.fn();
    const skyAdapter = { setMosaicOpacity } as unknown as SkyAdapter;
    // The reducer has already run when the saga sees the action, so the state holds the new value.
    const state = { color: { override: {}, opacity: 0.3 } };
    const channel = stdChannel();
    const task = runSaga(
        { channel, getState: () => state, context: { skyAdapter } },
        followDisplaySaga,
    );

    channel.put(opacityChanged(0.3));

    expect(setMosaicOpacity).toHaveBeenCalledWith(0.3);
    task.cancel();
});
