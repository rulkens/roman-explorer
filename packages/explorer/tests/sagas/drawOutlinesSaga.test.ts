import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { setSkyAdapter } from '../../src/resources/skyAdapter/skyAdapterHolder';
import { drawOutlinesSaga } from '../../src/sagas/drawOutlinesSaga';
import { viewSettled } from '../../src/store/sky/skySlice';

test('zoomed out, a view event redraws nothing; zoomed in, it does', () => {
    let radius = 50;
    const drawOutlines = vi.fn();
    setSkyAdapter({
        getView: () => ({ center: [0, 0], radius }),
        drawOutlines,
        setHighlight: () => {},
    } as unknown as SkyAdapter);
    const channel = stdChannel();
    const state = {
        selection: { current: { kind: 'none' } },
        skycells: { area: { status: 'idle' } },
    };
    const task = runSaga({ channel, dispatch: () => {}, getState: () => state }, drawOutlinesSaga);
    channel.put(viewSettled());
    expect(drawOutlines).not.toHaveBeenCalled();

    radius = 1;
    channel.put(viewSettled());
    expect(drawOutlines).toHaveBeenCalledTimes(1);
    task.cancel();
});
