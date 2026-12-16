import { fork, take } from 'redux-saga/effects';
import { skyReady } from '../../sky/actions';
import { coverageOpacitySaga } from '../../skycells/coverageOpacitySaga';
import { drawOutlinesSaga } from './drawOutlinesSaga';
import { exportSaga } from '../../export/exportSaga';
import { guardedSaga } from './guardedSaga';
import { layersSaga } from '../../layers/layersSaga';
import { measureSaga } from '../../mosaic/measureSaga';
import { mosaicSaga } from '../../mosaic/mosaicSaga';
import { processingRecipePersistenceSaga } from '../../processingRecipe/processingRecipePersistenceSaga';
import { searchSaga } from '../../search/searchSaga';
import { debugHashSaga } from '../../debug/debugHashSaga';
import { snapshotSaga } from '../../debug/snapshotSaga';
import { hashChangeSaga } from '../../sky/hashChangeSaga';
import { writeViewHashSaga } from '../../sky/writeViewHashSaga';
import { skyEventsSaga } from './skyEventsSaga';

/** Every saga below drives the sky adapter, so none starts before `skyReady`; early keys and clicks are ignored. */
export function* rootSaga() {
    // Touches no sky: the processing recipe library loads while Aladin starts.
    yield fork(guardedSaga, processingRecipePersistenceSaga);
    yield take(skyReady.type);
    yield fork(guardedSaga, skyEventsSaga);
    yield fork(guardedSaga, hashChangeSaga);
    yield fork(guardedSaga, writeViewHashSaga);
    yield fork(guardedSaga, drawOutlinesSaga);
    yield fork(guardedSaga, coverageOpacitySaga);
    yield fork(guardedSaga, mosaicSaga);
    yield fork(guardedSaga, measureSaga);
    yield fork(guardedSaga, searchSaga);
    yield fork(guardedSaga, layersSaga);
    yield fork(guardedSaga, debugHashSaga);
    yield fork(guardedSaga, exportSaga);
    yield fork(guardedSaga, snapshotSaga);
}
