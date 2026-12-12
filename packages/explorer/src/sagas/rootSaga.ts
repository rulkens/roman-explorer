import { fork, takeLatest } from 'redux-saga/effects';
import { skycellsRequested } from '../store/skycells/skycellsSlice';
import { areaSelectSaga } from './areaSelectSaga';
import { drawOutlinesSaga } from './drawOutlinesSaga';
import { loadIndexSaga } from './loadIndexSaga';
import { skyEventsSaga } from './skyEventsSaga';

export function* rootSaga() {
    yield takeLatest(skycellsRequested.type, loadIndexSaga);
    yield fork(skyEventsSaga);
    yield fork(drawOutlinesSaga);
    yield fork(areaSelectSaga);
}
