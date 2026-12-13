import type { Action } from '@reduxjs/toolkit';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { put } from 'redux-saga/effects';
import { plannedCoadds } from '../../../utils/mosaic/plannedCoadds';
import { poolStats } from '../../../utils/levels/poolStats';
import { levelManifestArrived, statsMeasured } from '../actions';
import { currentPlanSaga } from '../mosaicSaga/currentPlanSaga';

/**
 * Keeps the current plan's manifests by fileSetName and re-pools them when one arrives or the plan drops one, so
 * the pools are this plan's coadds alone. A late manifest from an earlier plan is dropped on arrival; a coadd the
 * plan keeps (a filter added, the box grown) stays pooled while the new run fetches it again, so no float of it
 * falls back to its preview meanwhile.
 */
export function* poolStatsSaga(pooled: Record<string, LevelManifest>, batch: Action[]) {
    const arrived = batch.filter(levelManifestArrived.match);
    for (const { payload } of arrived) pooled[payload.coadd.fileSetName] = payload;
    const planned = plannedCoadds(yield* currentPlanSaga());
    const dropped = Object.keys(pooled).filter((name) => !planned.has(name));
    for (const name of dropped) delete pooled[name];
    if (arrived.length > 0 || dropped.length > 0)
        yield put(statsMeasured(poolStats(Object.values(pooled))));
}
