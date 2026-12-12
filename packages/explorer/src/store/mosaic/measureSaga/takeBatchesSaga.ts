import type { Action } from '@reduxjs/toolkit';
import { buffers } from 'redux-saga';
import type { Channel } from 'redux-saga';
import { actionChannel, call, delay, flush, take } from 'redux-saga/effects';
import { MEASURE_THROTTLE_MS } from '../measureSaga.constants';

/**
 * A throttle that drops nothing (redux-saga's `throttle` would lose manifests): the first action runs at once,
 * and whatever arrives while the worker runs or during the next MEASURE_THROTTLE_MS runs after it as one batch.
 */
export function* takeBatchesSaga(pattern: string[], workerSaga: (batch: Action[]) => Generator) {
    const actions: Channel<Action> = yield actionChannel(pattern, buffers.expanding());
    while (true) {
        const first: Action = yield take(actions);
        const rest: Action[] = yield flush(actions);
        yield call(workerSaga, [first, ...rest]);
        yield delay(MEASURE_THROTTLE_MS);
    }
}
