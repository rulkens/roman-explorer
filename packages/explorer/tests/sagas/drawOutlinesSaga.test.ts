import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { SkyAdapter } from '../../src/@types/sky/SkyAdapter';
import { drawOutlinesSaga } from '../../src/store/@global/sagas/drawOutlinesSaga';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { createSkycellCache, mergeSkycells } from '../../src/services/skycellCache/skycellCache';
import { hoverChanged, viewSettled } from '../../src/store/sky/actions';

test('zoomed out, a view event redraws nothing; zoomed in, it does', () => {
    let radius = 50;
    const drawOutlines = vi.fn();
    const skyAdapter = {
        getView: () => ({ center: [0, 0], radius }),
        drawOutlines,
        setHighlight: () => {},
    } as unknown as SkyAdapter;
    const channel = stdChannel();
    const state = {
        selection: { current: { kind: 'none' } },
        skycells: { area: { status: 'idle' } },
    };
    const task = runSaga(
        {
            channel,
            dispatch: () => {},
            getState: () => state,
            context: { skyAdapter, skycellCache: createSkycellCache() },
        },
        drawOutlinesSaga,
    );
    channel.put(viewSettled());
    expect(drawOutlines).not.toHaveBeenCalled();

    radius = 1;
    channel.put(viewSettled());
    expect(drawOutlines).toHaveBeenCalledTimes(1);
    task.cancel();
});

test('hovering a cached skycell paints it; a cleared or unknown name clears the paint', () => {
    const setHover = vi.fn();
    const cell = { name: 'c1', corners: [] } as unknown as Skycell;
    const skycellCache = createSkycellCache();
    mergeSkycells(skycellCache, [cell], []);
    const skyAdapter = {
        getView: () => ({ center: [0, 0], radius: 50, fovDeg: 90, rotationDeg: 0 }),
        setHover,
    } as unknown as SkyAdapter;
    const channel = stdChannel();
    const task = runSaga(
        {
            channel,
            dispatch: () => {},
            getState: () => ({}),
            context: { skyAdapter, skycellCache },
        },
        drawOutlinesSaga,
    );

    channel.put(hoverChanged('c1'));
    expect(setHover).toHaveBeenLastCalledWith(cell);
    channel.put(hoverChanged(null));
    expect(setHover).toHaveBeenLastCalledWith(null);
    channel.put(hoverChanged('gone'));
    expect(setHover).toHaveBeenLastCalledWith(null);
    task.cancel();
});
