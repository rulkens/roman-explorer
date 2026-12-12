import {
    all,
    call,
    cancel,
    cancelled,
    fork,
    put,
    select,
    take,
    takeEvery,
} from 'redux-saga/effects';
import type { Task } from 'redux-saga';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import type { MosaicTile } from '../../@types/mosaic/MosaicTile';
import { buildTile } from '../../services/buildTile/buildTile';
import { opacityChanged } from '../color/actions';
import { mosaicCapped, mosaicCleared, mosaicProgress, mosaicReady } from './actions';
import { resolveRgb } from '../../utils/color/resolveRgb';
import { MOSAIC_BATCH, MOSAIC_CONCURRENCY } from '../../utils/mosaic/mosaic.constants';
import { mosaicSignature } from '../../utils/mosaic/mosaicSignature';
import { planMosaic } from '../../utils/mosaic/planMosaic';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import { resolveSelection } from '../../utils/selection/resolveSelection';
import { MOSAIC_WRITERS, RETRY_WRITERS } from './mosaicSaga.constants';
import type { Action } from '@reduxjs/toolkit';
import type { OkMosaicPlan } from '../../@types/mosaic/OkMosaicPlan';
import type { RgbOverride } from '../../@types/color/RgbOverride';
import type { SelectedArea } from '../../@types/selection/SelectedArea';
import { selectOpacity, selectOverride } from '../color/selectors';
import { selectSelectedArea } from '../@global/selectors/selectSelectedArea';
import { contextSaga } from '../@global/sagas/contextSaga';

function* currentPlanSaga() {
    const { current, areaStatus }: SelectedArea = yield select(selectSelectedArea);
    const override: RgbOverride = yield select(selectOverride);
    const cache = yield* contextSaga('skycellCache');
    const skycells = resolveSelection(current, cache, areaStatus === 'tooWide');
    return planMosaic(skycells, resolveRgb(coverageByFilter(skycells), override));
}

/** Builds tiles a few at a time and hands them to Aladin in batches; a cancel aborts the fetches. Returns how many failed. */
function* runMosaicSaga(plan: OkMosaicPlan) {
    const adapter = yield* contextSaga('skyAdapter');
    const abort = new AbortController();
    const total = plan.tiles.length;
    const queue = [...plan.tiles];
    let pending: MosaicTile[] = [];
    let done = 0;
    let failed = 0;
    let replaced = false;
    try {
        function* flushSaga() {
            // Read per batch: the slider may have moved while tiles were building.
            const opacity: number = yield select(selectOpacity);
            const batch = pending;
            pending = [];
            if (!replaced) {
                replaced = true;
                yield call(adapter.clearMosaic);
            }
            yield call(adapter.showMosaic, batch, opacity);
        }
        function* workerSaga() {
            for (let tile = queue.shift(); tile; tile = queue.shift()) {
                try {
                    // Not `pending.push(yield ...)`: that reads `pending` before the await, and a flush
                    // that swapped the array meanwhile would take a batch this tile never joins.
                    const built = (yield call(buildTile, tile, abort.signal)) as MosaicTile;
                    pending.push(built);
                } catch (error) {
                    if (abort.signal.aborted) return;
                    failed += 1;
                }
                done += 1;
                yield put(mosaicProgress({ done, total, failed }));
                if (pending.length >= MOSAIC_BATCH) yield call(flushSaga);
            }
        }
        yield put(mosaicProgress({ done, total, failed }));
        yield all(Array.from({ length: MOSAIC_CONCURRENCY }, () => call(workerSaga)));
        if (pending.length > 0 || !replaced) yield call(flushSaga);
        yield put(mosaicReady());
        return failed;
    } finally {
        if ((yield cancelled()) as boolean) abort.abort();
    }
}

/** Returns how many tiles failed to load. */
function* applySaga(plan: MosaicPlan) {
    const adapter = yield* contextSaga('skyAdapter');
    if (plan.status === 'capped') {
        yield call(adapter.clearMosaic);
        yield put(mosaicCapped());
    } else if (plan.tiles.length === 0) {
        yield call(adapter.clearMosaic);
        yield put(mosaicCleared());
    } else {
        return (yield call(runMosaicSaga, plan)) as number;
    }
    return 0;
}

/**
 * Like `takeLatest`, but a writer that leaves the mosaic unchanged (the cache merges on
 * every pan) does not restart it: a new selection or channel cancels the run in flight.
 */
export function* mosaicSaga() {
    const adapter = yield* contextSaga('skyAdapter');
    yield takeEvery(opacityChanged.type, function* (action: ReturnType<typeof opacityChanged>) {
        yield call(adapter.setMosaicOpacity, action.payload);
    });
    let task: Task | null = null;
    let signature = '';
    let retryable = false;
    while (true) {
        const action: Action = yield take(MOSAIC_WRITERS);
        const plan: MosaicPlan = yield call(currentPlanSaga);
        const next = mosaicSignature(plan);
        if (next === signature && !(retryable && RETRY_WRITERS.includes(action.type))) continue;
        signature = next;
        retryable = false;
        if (task) yield cancel(task);
        task = (yield fork(function* () {
            retryable = ((yield call(applySaga, plan)) as number) > 0;
        })) as Task;
    }
}
