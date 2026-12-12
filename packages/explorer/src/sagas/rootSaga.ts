import { fork, take } from 'redux-saga/effects';
import { skyReady } from '../store/sky/skySlice';
import { coverageOpacitySaga } from './coverageOpacitySaga';
import { drawOutlinesSaga } from './drawOutlinesSaga';
import { guardedSaga } from './guardedSaga';
import { layersSaga } from './debug/layersSaga';
import { mosaicSaga } from './mosaicSaga';
import { searchSaga } from './searchSaga';
import { debugHashSaga } from './url/debugHashSaga';
import { hashChangeSaga } from './url/hashChangeSaga';
import { initialViewSaga } from './url/initialViewSaga';
import { writeViewHashSaga } from './url/writeViewHashSaga';
import { skyEventsSaga } from './skyEventsSaga';

/** Every saga below drives the sky adapter, so none starts before `skyReady`; early keys and clicks are ignored. */
export function* rootSaga() {
    yield take(skyReady.type);
    yield fork(guardedSaga, skyEventsSaga);
    yield fork(guardedSaga, initialViewSaga);
    yield fork(guardedSaga, writeViewHashSaga);
    yield fork(guardedSaga, hashChangeSaga);
    yield fork(guardedSaga, drawOutlinesSaga);
    yield fork(guardedSaga, coverageOpacitySaga);
    yield fork(guardedSaga, mosaicSaga);
    yield fork(guardedSaga, searchSaga);
    yield fork(guardedSaga, layersSaga);
    yield fork(guardedSaga, debugHashSaga);
}
