import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { layersSaga } from '../../src/store/layers/layersSaga';
import { layerToggled } from '../../src/store/layers/actions';

test('applies every layer once at start, then one call per toggle with the store value', () => {
    const setLayerVisible = vi.fn();
    const skyAdapter = { setLayerVisible } as unknown as SkyAdapter;
    const state = { layers: { background: true, coverage: true, constellations: false } };
    const channel = stdChannel();
    const task = runSaga(
        { channel, dispatch: () => {}, getState: () => state, context: { skyAdapter } },
        layersSaga,
    );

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
