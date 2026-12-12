import { call, put, takeLatest } from 'redux-saga/effects';
import type { PayloadAction } from '@reduxjs/toolkit';
import { searchFailed, searchResolved, searchSubmitted } from './actions';
import { contextSaga } from '../@global/sagas/contextSaga';

function* gotoSaga(action: PayloadAction<{ name: string }>) {
    const adapter = yield* contextSaga('skyAdapter');
    try {
        yield call(adapter.gotoName, action.payload.name);
        yield put(searchResolved());
    } catch {
        yield put(searchFailed());
    }
}

export function* searchSaga() {
    yield takeLatest(searchSubmitted.type, gotoSaga);
}
