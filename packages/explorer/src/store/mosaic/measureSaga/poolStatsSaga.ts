import type { Action } from '@reduxjs/toolkit';
import { put, select } from 'redux-saga/effects';
import type { MosaicState } from '../../../@types/store/MosaicState';
import { levelManifestArrived, statsMeasured } from '../actions';
import { selectMosaic } from '../selectors';

/** Merges each coadd's histogram into its filter's pooled stats once per session; a coadd seen before adds nothing. */
export function* poolStatsSaga(batch: Action[]) {
    for (const action of batch.filter(levelManifestArrived.match)) {
        const { coadd, filter, histogram } = action.payload;
        const { pooled }: MosaicState = yield select(selectMosaic);
        if (!pooled.includes(coadd.fileSetName))
            yield put(statsMeasured({ fileSetName: coadd.fileSetName, filter, histogram }));
    }
}
