import type { Action } from '@reduxjs/toolkit';
import { buffers } from 'redux-saga';
import type { Channel } from 'redux-saga';
import { actionChannel, call, delay, flush, race, take } from 'redux-saga/effects';
import { MEASURE_THROTTLE_MS } from '../measureSaga.constants';

/**
 * A throttle that drops nothing (redux-saga's `throttle` would lose manifests): the first action runs at once,
 * and whatever arrives while the worker runs or during the next MEASURE_THROTTLE_MS runs after it as one batch.
 * An `urgent` action ends the wait at once (it is still in the channel, so it joins the batch): a new area must
 * not wear the old one's facts for the rest of the window.
 */
export function* takeBatchesSaga(
    pattern: string[],
    urgent: string[],
    workerSaga: (batch: Action[]) => Generator,
) {
    const actions: Channel<Action> = yield actionChannel(pattern, buffers.expanding());
    while (true) {
        const first: Action = yield take(actions);
        const rest: Action[] = yield flush(actions);
        yield call(workerSaga, [first, ...rest]);
        yield race([delay(MEASURE_THROTTLE_MS), take(urgent)]);
    }
}
