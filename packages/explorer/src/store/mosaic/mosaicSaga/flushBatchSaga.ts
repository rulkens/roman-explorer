import { call, select } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { MosaicRun } from '../../../@types/mosaic/MosaicRun';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../color/selectors';

/** Hands the built tiles to Aladin; a run's first batch replaces the previous mosaic. */
export function* flushBatchSaga(run: MosaicRun) {
    const adapter = yield* contextSaga('skyAdapter');
    // Read per batch: the slider may have moved while tiles were building.
    const display: MosaicDisplay = yield select(selectMosaicDisplay);
    const batch = run.pending;
    run.pending = [];
    if (!run.replaced) {
        run.replaced = true;
        yield call(adapter.clearMosaic);
    }
    yield call(adapter.showMosaic, batch, display.opacity);
}
