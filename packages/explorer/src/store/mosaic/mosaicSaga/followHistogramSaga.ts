import { buffers, eventChannel } from 'redux-saga';
import type { EventChannel, Task } from 'redux-saga';
import { cancel, fork, put, take } from 'redux-saga/effects';
import type { OutputHistogram } from '../../../@types/overlay/histogram/OutputHistogram';
import type { MosaicOverlay } from '../../../@types/overlay/MosaicOverlay';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { gpuStatusChanged, histogramMeasured } from '../actions';

/**
 * Keeps the store on the overlay's output histogram, one overlay lifetime at a time: SkyViewContainer
 * sets or nulls the context's overlay before each `gpuStatusChanged`, so after one the context holds the next.
 */
export function* followHistogramSaga() {
    while (true) {
        const overlay = yield* contextSaga('mosaicOverlay');
        const stream: Task | null = overlay ? yield fork(streamHistogramSaga, overlay) : null;
        yield take(gpuStatusChanged.type);
        if (stream) yield cancel(stream);
    }
}

function* streamHistogramSaga(overlay: MosaicOverlay) {
    // Sliding: only the newest histogram matters, so one waiting behind a put replaces the one before.
    const histograms: EventChannel<OutputHistogram> = eventChannel(
        (emit) => overlay.subscribe(emit),
        buffers.sliding(1),
    );
    try {
        while (true) {
            const histogram: OutputHistogram = yield take(histograms);
            yield put(histogramMeasured(histogram));
        }
    } finally {
        histograms.close();
    }
}
