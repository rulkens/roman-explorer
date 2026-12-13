import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { fork } from 'redux-saga/effects';
import type { SeamRun } from '../../@types/levels/SeamRun';
import { levelEdgesArrived, levelManifestArrived } from './actions';
import { MOSAIC_WRITERS } from './mosaicSaga.constants';
import { poolStatsSaga } from './measureSaga/poolStatsSaga';
import { solveSeamsSaga } from './measureSaga/solveSeamsSaga';
import { takeBatchesSaga } from './measureSaga/takeBatchesSaga';

/**
 * Turns what the level stream measured into display facts: the plan's histograms and σ grids into each filter's
 * pools (`statsMeasured`, again whenever the plan changes), and the plan's neighbour strips into per-coadd background
 * offsets (`offsetsMeasured`). Floats for a filter draw once its stats exist; until then its previews stand in.
 */
export function* measureSaga() {
    const run: SeamRun = { manifests: {}, edges: {} };
    const pooled: Record<string, LevelManifest> = {};
    yield fork(takeBatchesSaga, [levelManifestArrived.type, ...MOSAIC_WRITERS], (batch) =>
        poolStatsSaga(pooled, batch),
    );
    yield fork(takeBatchesSaga, [levelManifestArrived.type, levelEdgesArrived.type], (batch) =>
        solveSeamsSaga(run, batch),
    );
}
