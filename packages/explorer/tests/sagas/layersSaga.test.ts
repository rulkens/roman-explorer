import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { setSkyAdapter } from '../../src/resources/skyAdapter/skyAdapterHolder';
import { layersSaga } from '../../src/sagas/debug/layersSaga';
import { layerToggled } from '../../src/store/layers/layersSlice';

test('applies every layer once at start, then one call per toggle with the store value', () => {
    const setLayerVisible = vi.fn();
    setSkyAdapter({ setLayerVisible } as unknown as SkyAdapter);
    const state = { layers: { background: true, coverage: true, constellations: false } };
    const channel = stdChannel();
    const task = runSaga({ channel, dispatch: () => {}, getState: () => state }, layersSaga);

    expect(setLayerVisible.mock.calls).toEqual([
        ['background', true],
        ['coverage', true],
        ['constellations', false],
    ]);

    setLayerVisible.mockClear();
    state.layers.constellations = true; // the reducer already ran when the action reaches the saga
    channel.put(layerToggled('constellations'));
    expect(setLayerVisible.mock.calls).toEqual([['constellations', true]]);
    task.cancel();
});
