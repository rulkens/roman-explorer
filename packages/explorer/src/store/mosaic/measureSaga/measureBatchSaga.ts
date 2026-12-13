import type { Action } from '@reduxjs/toolkit';
import { put } from 'redux-saga/effects';
import type { MeasureRun } from '../../../@types/levels/MeasureRun';
import { poolStats } from '../../../utils/levels/poolStats';
import { areaCoadds } from '../../../utils/mosaic/areaCoadds';
import { recordsInArea } from '../../../utils/mosaic/recordsInArea';
import { seamOffsets } from '../../../utils/seams/seamOffsets';
import {
    levelEdgesArrived,
    levelManifestArrived,
    offsetsMeasured,
    statsMeasured,
} from '../actions';
import { currentPlanSaga } from '../mosaicSaga/currentPlanSaga';
import { currentSkycellsSaga } from '../mosaicSaga/currentSkycellsSaga';

/**
 * Keeps the area's manifests and edges, then re-pools when its manifests changed and re-solves the offsets when its
 * edges did. A late arrival from an earlier area is never kept. A re-sent manifest (a new run) changes nothing, but
 * re-sent edges re-solve: a cleared plan emptied `offsets` (selectionReset) while the area kept its edges here.
 * The stream sends every coadd's manifest before its edges, so a coadd with edges always has its WCS here.
 */
export function* measureBatchSaga(run: MeasureRun, batch: Action[]) {
    const area = areaCoadds(yield* currentPlanSaga(), yield* currentSkycellsSaga());
    const manifests = recordsInArea(run.manifests, area);
    const edges = recordsInArea(run.edges, area);
    let pools = Object.keys(manifests).length < Object.keys(run.manifests).length;
    let seams = Object.keys(edges).length < Object.keys(run.edges).length;
    run.manifests = manifests;
    run.edges = edges;
    for (const action of batch) {
        if (levelManifestArrived.match(action)) {
            const name = action.payload.coadd.fileSetName;
            if (!area.has(name) || name in run.manifests) continue;
            run.manifests[name] = action.payload;
            pools = true;
        }
        if (levelEdgesArrived.match(action) && area.has(action.payload.fileSetName)) {
            run.edges[action.payload.fileSetName] = action.payload.edges;
            seams = true;
        }
    }
    if (pools) yield put(statsMeasured(poolStats(Object.values(run.manifests))));
    if (seams) yield put(offsetsMeasured(seamOffsets(Object.values(run.manifests), run.edges)));
}
