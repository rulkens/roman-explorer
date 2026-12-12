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
import type { MosaicPlan } from '../@types/mosaic/MosaicPlan';
import type { MosaicTile } from '../@types/mosaic/MosaicTile';
import type { RootState } from '../@types/store/RootState';
import { buildTile } from '../resources/buildTile';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { getSkycellCache } from '../resources/skycellCache';
import { channelChosen, opacityChanged } from '../store/color/colorSlice';
import {
    mosaicCapped,
    mosaicCleared,
    mosaicProgress,
    mosaicReady,
} from '../store/mosaic/mosaicSlice';
import { selectionChanged, selectionCleared } from '../store/selection/selectionSlice';
import { skycellsMerged, skycellsTooWide } from '../store/skycells/skycellsSlice';
import { resolveRgb } from '../utils/color/resolveRgb';
import { MOSAIC_BATCH, MOSAIC_CONCURRENCY } from '../utils/mosaic/mosaic.constants';
import { mosaicSignature } from '../utils/mosaic/mosaicSignature';
import { planMosaic } from '../utils/mosaic/planMosaic';
import { coverageByFilter } from '../utils/selection/coverageByFilter';
import { resolveSelection } from '../utils/selection/resolveSelection';

/** What the mosaic is computed from: the selection, its cache, the area's verdict and the channel picks. */
export const MOSAIC_WRITERS = [
    selectionChanged.type,
    selectionCleared.type,
    channelChosen.type,
    skycellsMerged.type,
    skycellsTooWide.type,
];

// Only a person's own pick re-runs an unchanged plan that left tiles failed; a cache merge must not.
const RETRY_WRITERS: string[] = [selectionChanged.type, channelChosen.type];

type OkPlan = Extract<MosaicPlan, { status: 'ok' }>;

function* currentPlanSaga() {
    const {
        current,
        areaStatus,
        override,
    }: {
        current: RootState['selection']['current'];
        areaStatus: string;
        override: RootState['color']['override'];
    } = yield select((state: RootState) => ({
        current: state.selection.current,
        areaStatus: state.skycells.area.status,
        override: state.color.override,
    }));
    const skycells = resolveSelection(current, getSkycellCache(), areaStatus === 'tooWide');
    return planMosaic(skycells, resolveRgb(coverageByFilter(skycells), override));
}

/** Builds tiles a few at a time and hands them to Aladin in batches; a cancel aborts the fetches. Returns how many failed. */
function* runMosaicSaga(plan: OkPlan) {
    const adapter = getSkyAdapter()!;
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
            const opacity: number = yield select((state: RootState) => state.color.opacity);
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
    if (plan.status === 'capped') {
        yield call(getSkyAdapter()!.clearMosaic);
        yield put(mosaicCapped());
    } else if (plan.tiles.length === 0) {
        yield call(getSkyAdapter()!.clearMosaic);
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
    yield takeEvery(opacityChanged.type, function* (action: ReturnType<typeof opacityChanged>) {
        yield call(getSkyAdapter()!.setMosaicOpacity, action.payload);
    });
    let task: Task | null = null;
    let signature = '';
    let retryable = false;
    while (true) {
        const action: { type: string } = yield take(MOSAIC_WRITERS);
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
