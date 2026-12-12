import { runSaga } from 'redux-saga';
import { afterEach, expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { setSkyAdapter } from '../../src/resources/skyAdapter/skyAdapterHolder';
import { initialViewSaga } from '../../src/store/sky/initialViewSaga';

afterEach(() => vi.unstubAllGlobals());

test('a link moves the sky and dispatches nothing itself: a move that emits no event must not strand the view unsettled', async () => {
    vi.stubGlobal('window', { location: { hash: '#ra=10&dec=20&fov=360' } });
    const setView = vi.fn();
    setSkyAdapter({ setView } as unknown as SkyAdapter);
    const dispatched: unknown[] = [];
    await runSaga({ dispatch: (a) => dispatched.push(a) }, initialViewSaga).toPromise();
    expect(setView).toHaveBeenCalledWith({ center: [10, 20], fovDeg: 360, rotationDeg: 0 });
    expect(dispatched).toEqual([]);
});
