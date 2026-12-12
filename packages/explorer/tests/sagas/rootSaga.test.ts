import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { createSkycellCache } from '../../src/services/skycellCache/skycellCache';
import { guardedSaga } from '../../src/store/@global/sagas/guardedSaga';
import { rootSaga } from '../../src/store/@global/sagas/rootSaga';
import { selectionCleared } from '../../src/store/selection/actions';
import { skyReady } from '../../src/store/sky/actions';

const skycellCache = createSkycellCache();

test('an early Esc is ignored; after skyReady the sagas start and use the adapter', () => {
    const channel = stdChannel();
    const subscribe = vi.fn(() => () => {});
    const adapter = {
        subscribe,
        showCoverage: async () => {},
        getView: () => ({ center: [0, 0], radius: 1, fovDeg: 1, rotationDeg: 0 }),
        drawOutlines: () => {},
        setHighlight: () => {},
        setCoverageOpacity: () => {},
        setLayerVisible: () => {},
    } as unknown as SkyAdapter;
    const state = {
        layers: { background: true, coverage: true, constellations: false },
        selection: { current: { kind: 'none' } },
        skycells: { view: { status: 'idle' }, area: { status: 'idle' } },
    };
    const task = runSaga(
        { channel, dispatch: () => {}, getState: () => state, context: { skycellCache } },
        rootSaga,
    );

    channel.put(selectionCleared());
    expect(task.isRunning()).toBe(true);
    expect(subscribe).not.toHaveBeenCalled();

    task.setContext({ skyAdapter: adapter }); // as SkyViewContainer does, before skyReady
    channel.put(skyReady());
    expect(subscribe).toHaveBeenCalled();
    task.cancel();
});

test('guarded logs a failing saga instead of rethrowing it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    function* boomSaga() {
        throw new Error('x');
    }
    await runSaga({}, guardedSaga, boomSaga).toPromise();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
});
