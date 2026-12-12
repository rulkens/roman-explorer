import type { Action } from '@reduxjs/toolkit';
import type { Task } from 'redux-saga';
import { call, cancel, fork, take } from 'redux-saga/effects';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import { mosaicSignature } from '../../utils/mosaic/mosaicSignature';
import { currentPlanSaga } from './mosaicSaga/currentPlanSaga';
import { failedTiles } from './mosaicSaga/failedTiles';
import { followDisplaySaga } from './mosaicSaga/followDisplaySaga';
import { showPlanSaga } from './mosaicSaga/showPlanSaga';
import { MOSAIC_WRITERS, RETRY_WRITERS } from './mosaicSaga.constants';

/**
 * The mosaic follows the selection and the channel picks. Like `takeLatest`, but a writer that
 * leaves the plan unchanged (the cache merges on every pan) does not restart it, unless a person's
 * own pick asks again after tiles failed.
 */
export function* mosaicSaga() {
    yield fork(followDisplaySaga);
    let shown = '';
    let run: Task | null = null;
    while (true) {
        const action: Action = yield take(MOSAIC_WRITERS);
        const plan: MosaicPlan = yield call(currentPlanSaga);
        const retry = RETRY_WRITERS.includes(action.type) && failedTiles(run) > 0;
        const signature = mosaicSignature(plan);
        if (signature === shown && !retry) continue;
        shown = signature;
        if (run) yield cancel(run);
        run = (yield fork(showPlanSaga, plan)) as Task;
    }
}
