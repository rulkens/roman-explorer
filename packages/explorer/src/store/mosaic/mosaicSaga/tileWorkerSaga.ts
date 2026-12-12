import { call, put } from 'redux-saga/effects';
import type { MosaicRun } from '../../../@types/mosaic/MosaicRun';
import type { MosaicTile } from '../../../@types/mosaic/MosaicTile';
import { buildTile } from '../../../services/buildTile/buildTile';
import { MOSAIC_BATCH } from '../../../utils/mosaic/mosaic.constants';
import { mosaicProgress } from '../actions';
import { flushBatchSaga } from './flushBatchSaga';
import { progressOf } from './utils/progressOf';

/** Takes tiles off the run's queue until it is empty: a failed tile is counted and skipped, an aborted run stops. */
export function* tileWorkerSaga(run: MosaicRun) {
    for (let tile = run.queue.shift(); tile; tile = run.queue.shift()) {
        try {
            // Not `run.pending.push(yield ...)`: that reads `pending` before the await, and a flush
            // that swapped the array meanwhile would take a batch this tile never joins.
            const built = (yield call(buildTile, tile, run.abort.signal)) as MosaicTile;
            run.pending.push(built);
        } catch {
            if (run.abort.signal.aborted) return;
            run.failed += 1;
        }
        run.done += 1;
        yield put(mosaicProgress(progressOf(run)));
        if (run.pending.length >= MOSAIC_BATCH) yield call(flushBatchSaga, run);
    }
}
