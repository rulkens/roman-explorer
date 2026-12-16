import type { Action } from '@reduxjs/toolkit';
import type { Task } from 'redux-saga';
import { call, cancel, fork, select, take } from 'redux-saga/effects';
import type { KnownManifests } from '../../@types/levels/KnownManifests';
import type { ResidentChunks } from '../../@types/levels/ResidentChunks';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import type { MosaicState } from '../../@types/store/slices/MosaicState';
import { mosaicSignature } from '../../utils/mosaic/mosaicSignature';
import { currentPlanSaga } from './mosaicSaga/currentPlanSaga';
import { followClipInspectSaga } from './mosaicSaga/followClipInspectSaga';
import { followDisplaySaga } from './mosaicSaga/followDisplaySaga';
import { followHistogramSaga } from './mosaicSaga/followHistogramSaga';
import { showPlanSaga } from './mosaicSaga/showPlanSaga';
import { MOSAIC_WRITERS, RETRY_WRITERS } from './mosaicSaga.constants';
import { selectMosaic } from './selectors/selectMosaic';

/**
 * The mosaic follows the selection and the mix's filters. Like `takeLatest`, but a writer that
 * leaves the plan unchanged (a cache merge on every pan, a colour pick) does not restart it, unless
 * a retry writer comes after levels failed (the stream never finishes, so the count is
 * read from the store, not from the run). The resident chunks outlive each run, as the overlay's textures do, and so do the manifests.
 */
export function* mosaicSaga() {
    yield fork(followDisplaySaga);
    yield fork(followHistogramSaga);
    yield fork(followClipInspectSaga);
    let shown = '';
    let run: Task | null = null;
    const resident: ResidentChunks = { ids: [] };
    const known: KnownManifests = { byFileSet: {} };
    while (true) {
        const action: Action = yield take(MOSAIC_WRITERS);
        const plan: MosaicPlan = yield call(currentPlanSaga);
        const { failed }: MosaicState = yield select(selectMosaic);
        const retry = RETRY_WRITERS.includes(action.type) && failed > 0;
        const signature = mosaicSignature(plan);
        if (signature === shown && !retry) continue;
        shown = signature;
        if (run) yield cancel(run);
        run = (yield fork(showPlanSaga, plan, resident, known)) as Task;
    }
}
