import { fork } from 'redux-saga/effects';
import type { MeasureRun } from '../../@types/levels/MeasureRun';
import { levelEdgesArrived, levelManifestArrived } from './actions';
import { MOSAIC_WRITERS } from './mosaicSaga.constants';
import { measureBatchSaga } from './measureSaga/measureBatchSaga';
import { takeBatchesSaga } from './measureSaga/takeBatchesSaga';

/**
 * Turns what the level stream measured into display facts for the selected area: its histograms and σ grids into
 * each filter's pools (`statsMeasured`), and its neighbour strips into per-coadd background offsets
 * (`offsetsMeasured`), again whenever the area changes. Floats for a filter draw once its stats exist; until then
 * its previews stand in.
 */
export function* measureSaga() {
    const run: MeasureRun = { manifests: {}, edges: {} };
    yield fork(
        takeBatchesSaga,
        [levelManifestArrived.type, levelEdgesArrived.type, ...MOSAIC_WRITERS],
        MOSAIC_WRITERS,
        (batch) => measureBatchSaga(run, batch),
    );
}
