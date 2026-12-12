import { fork, take } from 'redux-saga/effects';
import { skyReady } from '../store/sky/skySlice';
import { areaSelectSaga } from './areaSelectSaga';
import { coverageOpacitySaga } from './coverageOpacitySaga';
import { drawOutlinesSaga } from './drawOutlinesSaga';
import { guarded } from './guarded';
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
    yield fork(guarded, skyEventsSaga);
    yield fork(guarded, initialViewSaga);
    yield fork(guarded, writeViewHashSaga);
    yield fork(guarded, hashChangeSaga);
    yield fork(guarded, drawOutlinesSaga);
    yield fork(guarded, areaSelectSaga);
    yield fork(guarded, coverageOpacitySaga);
    yield fork(guarded, mosaicSaga);
    yield fork(guarded, searchSaga);
    yield fork(guarded, layersSaga);
    yield fork(guarded, debugHashSaga);
}
