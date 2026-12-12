import { runSaga } from 'redux-saga';
import { afterEach, expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { hashChangeSaga } from '../../src/store/sky/hashChangeSaga';

afterEach(() => vi.unstubAllGlobals());

test('the opening link moves the sky and dispatches nothing itself: a move that emits no event must not strand the view unsettled', () => {
    vi.stubGlobal('window', {
        location: { hash: '#ra=10&dec=20&fov=360' },
        addEventListener: () => {},
        removeEventListener: () => {},
    });
    const setView = vi.fn();
    const skyAdapter = { setView } as unknown as SkyAdapter;
    const dispatched: unknown[] = [];
    const task = runSaga(
        { dispatch: (a) => dispatched.push(a), context: { skyAdapter } },
        hashChangeSaga,
    );
    expect(setView).toHaveBeenCalledWith({ center: [10, 20], fovDeg: 360, rotationDeg: 0 });
    expect(dispatched).toEqual([]);
    task.cancel();
});
