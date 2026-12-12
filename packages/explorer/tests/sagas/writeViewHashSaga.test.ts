import { runSaga } from 'redux-saga';
import { afterEach, expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import type { SkyEvent } from '../../src/@types/sky/SkyEvent';
import { setSkyAdapter } from '../../src/resources/skyAdapter/skyAdapterHolder';
import { writeViewHashSaga } from '../../src/store/sky/writeViewHashSaga';
import { VIEW_DEBOUNCE_MS } from '../../src/utils/sky/sky.constants';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

function setup(hash: string) {
    vi.useFakeTimers();
    const location = { hash };
    const replaceState = vi.fn((_s: null, _t: string, url: string) => (location.hash = url));
    vi.stubGlobal('window', { location, history: { replaceState } });
    let emit: (e: SkyEvent) => void = () => {};
    setSkyAdapter({
        getView: () => ({ center: [141.18234, 26.75], radius: 1, fovDeg: 0.5123, rotationDeg: 0 }),
        subscribe: (listener: (e: SkyEvent) => void) => {
            emit = listener;
            return () => {};
        },
    } as unknown as SkyAdapter);
    const task = runSaga({}, writeViewHashSaga);
    return { replaceState, emit: (e: SkyEvent) => emit(e), task };
}

const view: SkyEvent = { kind: 'view', center: [0, 0], radius: 1, fovDeg: 1, rotationDeg: 0 };

test('a burst of view events writes the view once, after it settles, keeping other params', async () => {
    const { replaceState, emit, task } = setup('#debug');
    emit(view);
    emit(view);
    await vi.advanceTimersByTimeAsync(VIEW_DEBOUNCE_MS - 1);
    expect(replaceState).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(replaceState).toHaveBeenCalledWith(null, '', '#debug&ra=141.1823&dec=26.75&fov=0.512');
    task.cancel();
});

test('nothing is written without a view event, and an unchanged view is not rewritten', async () => {
    const { replaceState, emit, task } = setup('#ra=141.1823&dec=26.75&fov=0.512');
    emit({ kind: 'hover', skycell: null });
    await vi.advanceTimersByTimeAsync(VIEW_DEBOUNCE_MS * 2);
    emit(view);
    await vi.advanceTimersByTimeAsync(VIEW_DEBOUNCE_MS);
    expect(replaceState).not.toHaveBeenCalled();
    task.cancel();
});
