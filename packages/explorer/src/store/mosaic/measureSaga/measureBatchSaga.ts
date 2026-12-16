import type { Action } from '@reduxjs/toolkit';
import { put, select } from 'redux-saga/effects';
import type { MeasuredPools } from '../../../@types/mosaic/MeasuredPools';
import type { MosaicState } from '../../../@types/store/slices/MosaicState';
import type { MeasureRun } from '../../../@types/levels/MeasureRun';
import { poolStats } from '../../../utils/levels/poolStats';
import { areaCoadds } from '../../../utils/mosaic/areaCoadds';
import { recordsInArea } from '../../../utils/mosaic/recordsInArea';
import { backgroundPlanes } from '../../../utils/seams/backgroundPlanes';
import { samePlanes } from '../../../utils/seams/samePlanes';
import { seamOffsets } from '../../../utils/seams/seamOffsets';
import {
    levelEdgesArrived,
    levelManifestArrived,
    offsetsMeasured,
    planesMeasured,
    statsMeasured,
} from '../actions';
import { currentSkycellsSaga } from '../mosaicSaga/currentSkycellsSaga';
import { selectMosaic } from '../selectors/selectMosaic';

/**
 * Keeps the area's manifests and edges, then re-pools when its manifests changed and re-solves the offsets when its
 * edges did; either refits the background planes from both, taking the input that did not change from the store (its
 * one home) and putting the planes only when they differ from the store's. A late arrival from an earlier area is
 * never kept. A re-sent manifest (a new run) changes nothing, but re-sent edges re-solve: a cleared plan emptied
 * `offsets` (selectionReset) while the area kept its edges here.
 * The stream sends every coadd's manifest before its edges, so a coadd with edges always has its WCS here.
 */
export function* measureBatchSaga(run: MeasureRun, batch: Action[]) {
    const area = areaCoadds(yield* currentSkycellsSaga());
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
    if (!pools && !seams) return;
    const coadds = Object.values(run.manifests);
    const last: MosaicState = yield select(selectMosaic);
    const measured: MeasuredPools = pools ? poolStats(coadds) : last;
    const offsets = seams ? seamOffsets(coadds, run.edges) : last.offsets;
    if (pools) yield put(statsMeasured(measured));
    if (seams) yield put(offsetsMeasured(offsets));
    const planes = backgroundPlanes(coadds, run.edges, offsets, measured);
    if (!samePlanes(planes, last.planes)) yield put(planesMeasured(planes));
}
