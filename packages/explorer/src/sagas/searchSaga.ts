import { call, put, takeLatest } from 'redux-saga/effects';
import type { PayloadAction } from '@reduxjs/toolkit';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { searchFailed, searchResolved, searchSubmitted } from '../store/search/searchSlice';

function* gotoSaga(action: PayloadAction<{ name: string }>) {
    try {
        yield call(() => getSkyAdapter()!.gotoName(action.payload.name));
        yield put(searchResolved());
    } catch {
        yield put(searchFailed());
    }
}

export function* searchSaga() {
    yield takeLatest(searchSubmitted.type, gotoSaga);
}
