import { fork } from 'redux-saga/effects';
import { areaSelectSaga } from './areaSelectSaga';
import { drawOutlinesSaga } from './drawOutlinesSaga';
import { searchSaga } from './searchSaga';
import { skyEventsSaga } from './skyEventsSaga';

export function* rootSaga() {
    yield fork(skyEventsSaga);
    yield fork(drawOutlinesSaga);
    yield fork(areaSelectSaga);
    yield fork(searchSaga);
}
