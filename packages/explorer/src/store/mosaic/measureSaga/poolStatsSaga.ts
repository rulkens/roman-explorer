import type { Action } from '@reduxjs/toolkit';
import { put } from 'redux-saga/effects';
import { levelManifestArrived, statsMeasured } from '../actions';

/** Hands each coadd's histogram to its filter's pooled stats; the reducer ignores a coadd it has seen. */
export function* poolStatsSaga(batch: Action[]) {
    for (const { payload } of batch.filter(levelManifestArrived.match))
        yield put(
            statsMeasured({
                fileSetName: payload.coadd.fileSetName,
                filter: payload.filter,
                histogram: payload.histogram,
            }),
        );
}
