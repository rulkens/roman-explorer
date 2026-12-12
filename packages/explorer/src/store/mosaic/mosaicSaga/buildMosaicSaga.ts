import { all, call, cancelled, put } from 'redux-saga/effects';
import type { OkMosaicPlan } from '../../../@types/mosaic/OkMosaicPlan';
import { MOSAIC_CONCURRENCY } from '../../../utils/mosaic/mosaic.constants';
import { mosaicProgress, mosaicReady } from '../actions';
import { flushBatchSaga } from './flushBatchSaga';
import { tileWorkerSaga } from './tileWorkerSaga';
import { createMosaicRun } from './utils/createMosaicRun';
import { progressOf } from './utils/progressOf';

/** Builds the tiles a few at a time and hands them to Aladin in batches; a cancel aborts the fetches. Returns how many failed. */
export function* buildMosaicSaga(plan: OkMosaicPlan) {
    const run = createMosaicRun(plan.tiles);
    try {
        yield put(mosaicProgress(progressOf(run)));
        yield all(Array.from({ length: MOSAIC_CONCURRENCY }, () => call(tileWorkerSaga, run)));
        // A run whose every tile failed still flushes once, so the previous mosaic goes.
        if (run.pending.length > 0 || !run.replaced) yield call(flushBatchSaga, run);
        yield put(mosaicReady());
        return run.failed;
    } finally {
        if ((yield cancelled()) as boolean) run.abort.abort();
    }
}
