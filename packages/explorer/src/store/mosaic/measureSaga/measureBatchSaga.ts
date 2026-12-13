import type { Action } from '@reduxjs/toolkit';
import { put } from 'redux-saga/effects';
import type { MeasureRun } from '../../../@types/levels/MeasureRun';
import { poolStats } from '../../../utils/levels/poolStats';
import { areaCoadds } from '../../../utils/mosaic/areaCoadds';
import { seamOffsets } from '../../../utils/seams/seamOffsets';
import {
    levelEdgesArrived,
    levelManifestArrived,
    offsetsMeasured,
    statsMeasured,
} from '../actions';
import { currentPlanSaga } from '../mosaicSaga/currentPlanSaga';
import { currentSkycellsSaga } from '../mosaicSaga/currentSkycellsSaga';

/** Removes the records outside `area`; whether any was there. */
function dropOutside(records: Record<string, unknown>, area: Set<string>): boolean {
    const outside = Object.keys(records).filter((name) => !area.has(name));
    for (const name of outside) delete records[name];
    return outside.length > 0;
}

/**
 * Keeps the area's manifests and edges, then re-pools when its manifests changed and re-solves the offsets when its
 * edges did. A late arrival from an earlier area is never kept. A re-sent manifest (a new run) changes nothing, but
 * re-sent edges re-solve: a cleared plan emptied `offsets` (selectionReset) while the area kept its edges here.
 * The stream sends every coadd's manifest before its edges, so a coadd with edges always has its WCS here.
 */
export function* measureBatchSaga(run: MeasureRun, batch: Action[]) {
    const area = areaCoadds(yield* currentPlanSaga(), yield* currentSkycellsSaga());
    let pools = dropOutside(run.manifests, area);
    let seams = dropOutside(run.edges, area);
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
