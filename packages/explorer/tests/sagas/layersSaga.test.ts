import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { layersSaga } from '../../src/store/layers/layersSaga';
import { layerToggled, mosaicOpacityChanged } from '../../src/store/layers/actions';

function start(mosaicOverlay: MosaicOverlay | null) {
    const setLayerVisible = vi.fn();
    const skyAdapter = { setLayerVisible } as unknown as SkyAdapter;
    const state = {
        layers: {
            visible: { background: true, coverage: true, constellations: false },
            mosaicOpacity: 0.6,
        },
    };
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: () => {},
            getState: () => state,
            context: { skyAdapter, mosaicOverlay },
        },
        layersSaga,
    );
    return { setLayerVisible, state, channel, task };
}

test('applies every layer once at start, then one call per toggle with the store value', () => {
    const { setLayerVisible, state, channel, task } = start(null);
    expect(setLayerVisible.mock.calls).toEqual([
        ['background', true],
        ['coverage', true],
        ['constellations', false],
    ]);

    setLayerVisible.mockClear();
    state.layers.visible.constellations = true; // the reducer already ran when the action reaches the saga
    channel.put(layerToggled('constellations'));
    expect(setLayerVisible.mock.calls).toEqual([['constellations', true]]);
    task.cancel();
});

test("the overlay gets the store's mosaic opacity at start and on every change", () => {
    const setOpacity = vi.fn();
    const { state, channel, task } = start({ setOpacity } as unknown as MosaicOverlay);
    expect(setOpacity.mock.calls).toEqual([[0.6]]);

    state.layers.mosaicOpacity = 0.3;
    channel.put(mosaicOpacityChanged(0.3));
    expect(setOpacity.mock.calls).toEqual([[0.6], [0.3]]);
    task.cancel();
});
