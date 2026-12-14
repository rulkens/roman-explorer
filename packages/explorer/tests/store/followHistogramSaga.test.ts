import type { Action } from '@reduxjs/toolkit';
import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { OutputHistogram } from '../../src/@types/overlay/histogram/OutputHistogram';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { SagaContext } from '../../src/@types/store/SagaContext';
import { gpuStatusChanged, histogramMeasured } from '../../src/store/mosaic/actions';
import { followHistogramSaga } from '../../src/store/mosaic/mosaicSaga/followHistogramSaga';

const histogram = (total: number): OutputHistogram => ({
    bins: { red: [total], green: [total], blue: [total] },
    total,
    clip: { shadows: 0, highlights: 0 },
});

function fakeOverlay() {
    const sent = { listener: (_: OutputHistogram) => {} };
    const unsubscribe = vi.fn();
    const overlay = {
        subscribe: vi.fn((listener: (histogram: OutputHistogram) => void) => {
            sent.listener = listener;
            return unsubscribe;
        }),
    } as unknown as MosaicOverlay;
    return { overlay, sent, unsubscribe };
}

function follow(mosaicOverlay: MosaicOverlay) {
    const channel = stdChannel();
    const actions: Action[] = [];
    // runSaga's tasks read the context through this object, so a test can swap the overlay as SkyViewContainer does.
    const context: Partial<SagaContext> = { mosaicOverlay };
    const task = runSaga(
        { channel, context, dispatch: (action: Action) => void actions.push(action) },
        followHistogramSaga,
    );
    return { channel, context, actions, task };
}

test('followHistogramSaga puts each histogram the overlay emits', () => {
    const { overlay, sent } = fakeOverlay();
    const { actions, task } = follow(overlay);
    const first = histogram(1);
    const second = histogram(2);

    sent.listener(first);
    sent.listener(second);

    expect(actions).toEqual([histogramMeasured(first), histogramMeasured(second)]);
    expect((actions[0] as ReturnType<typeof histogramMeasured>).payload).toBe(first);
    task.cancel();
});

test('followHistogramSaga unsubscribes when the GPU status changes and follows the overlay the context then holds', () => {
    const old = fakeOverlay();
    const { channel, context, actions, task } = follow(old.overlay);

    context.mosaicOverlay = null;
    channel.put(gpuStatusChanged('lost'));
    old.sent.listener(histogram(1));

    expect(old.unsubscribe).toHaveBeenCalledTimes(1);
    expect(actions).toEqual([]);

    const next = fakeOverlay();
    context.mosaicOverlay = next.overlay;
    channel.put(gpuStatusChanged('ready'));
    next.sent.listener(histogram(2));

    expect(actions).toEqual([histogramMeasured(histogram(2))]);
    task.cancel();
});
