import { fork } from 'redux-saga/effects';
import type { SeamRun } from '../../@types/levels/SeamRun';
import { levelEdgesArrived, levelManifestArrived } from './actions';
import { poolStatsSaga } from './measureSaga/poolStatsSaga';
import { solveSeamsSaga } from './measureSaga/solveSeamsSaga';
import { takeBatchesSaga } from './measureSaga/takeBatchesSaga';

/**
 * Turns what the level stream measured into display facts: each new coadd's histogram into its filter's pooled
 * stats (`statsMeasured`), and the plan's neighbour strips into per-coadd background offsets (`offsetsMeasured`).
 * Floats for a filter draw once its stats exist; until then its previews stand in.
 */
export function* measureSaga() {
    const run: SeamRun = { manifests: {}, edges: {} };
    yield fork(takeBatchesSaga, [levelManifestArrived.type], poolStatsSaga);
    yield fork(takeBatchesSaga, [levelManifestArrived.type, levelEdgesArrived.type], (batch) =>
        solveSeamsSaga(run, batch),
    );
}
