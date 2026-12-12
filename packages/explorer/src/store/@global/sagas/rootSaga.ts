import { fork, take } from 'redux-saga/effects';
import { skyReady } from '../../sky/actions';
import { coverageOpacitySaga } from '../../skycells/coverageOpacitySaga';
import { drawOutlinesSaga } from './drawOutlinesSaga';
import { guardedSaga } from './guardedSaga';
import { layersSaga } from '../../layers/layersSaga';
import { mosaicSaga } from '../../mosaic/mosaicSaga';
import { searchSaga } from '../../search/searchSaga';
import { debugHashSaga } from '../../debug/debugHashSaga';
import { hashChangeSaga } from '../../sky/hashChangeSaga';
import { initialViewSaga } from '../../sky/initialViewSaga';
import { writeViewHashSaga } from '../../sky/writeViewHashSaga';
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
