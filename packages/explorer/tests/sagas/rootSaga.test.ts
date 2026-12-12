import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { setSkyAdapter } from '../../src/resources/skyAdapter/skyAdapterHolder';
import { guarded } from '../../src/sagas/guarded';
import { rootSaga } from '../../src/sagas/rootSaga';
import { selectionCleared, selectToolToggled } from '../../src/store/selection/selectionSlice';
import { skyReady } from '../../src/store/sky/skySlice';

test('an early tool toggle or Esc is ignored; after skyReady the sagas start and use the adapter', () => {
    setSkyAdapter(null as never); // reading it before skyReady would throw
    const channel = stdChannel();
    const subscribe = vi.fn(() => () => {});
    const adapter = {
        subscribe,
        showCoverage: async () => {},
        getView: () => ({ center: [0, 0], radius: 1, fovDeg: 1, rotationDeg: 0 }),
        drawOutlines: () => {},
        setHighlight: () => {},
        setCoverageOpacity: () => {},
        beginAreaSelect: () => {},
        endAreaSelect: () => {},
        setLayerVisible: () => {},
    } as unknown as SkyAdapter;
    const state = {
        layers: { background: true, coverage: true, constellations: false },
        selection: { armed: false, current: { kind: 'none' } },
        skycells: { view: { status: 'idle' }, area: { status: 'idle' } },
    };
    const task = runSaga({ channel, dispatch: () => {}, getState: () => state }, rootSaga);

    channel.put(selectToolToggled());
    channel.put(selectionCleared());
    expect(task.isRunning()).toBe(true);
    expect(subscribe).not.toHaveBeenCalled();

    setSkyAdapter(adapter);
    channel.put(skyReady());
    expect(subscribe).toHaveBeenCalled();
    task.cancel();
});

test('guarded logs a failing saga instead of rethrowing it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    function* boom() {
        throw new Error('x');
    }
    await runSaga({}, guarded, boom).toPromise();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
});
