import type { Action } from '@reduxjs/toolkit';
import { put } from 'redux-saga/effects';
import type { SeamRun } from '../../../@types/levels/SeamRun';
import { plannedCoadds } from '../../../utils/mosaic/plannedCoadds';
import { seamOffsets } from '../../../utils/seams/seamOffsets';
import { levelEdgesArrived, levelManifestArrived, offsetsMeasured } from '../actions';
import { currentPlanSaga } from '../mosaicSaga/currentPlanSaga';

/**
 * Keeps manifests and edges by fileSetName and, when edges arrived, re-solves the current plan's offsets. The
 * stream sends every coadd's manifest before its edges, so a coadd with edges always has its WCS here.
 */
export function* solveSeamsSaga(run: SeamRun, batch: Action[]) {
    for (const action of batch) {
        if (levelManifestArrived.match(action))
            run.manifests[action.payload.coadd.fileSetName] = action.payload;
        if (levelEdgesArrived.match(action))
            run.edges[action.payload.fileSetName] = action.payload.edges;
    }
    if (!batch.some(levelEdgesArrived.match)) return;
    // A late arrival from an earlier selection, and everything the selection dropped, is forgotten here.
    const planned = plannedCoadds(yield* currentPlanSaga());
    for (const kept of [run.manifests, run.edges])
        for (const name of Object.keys(kept)) if (!planned.has(name)) delete kept[name];
    yield put(offsetsMeasured(seamOffsets(Object.values(run.manifests), run.edges)));
}
