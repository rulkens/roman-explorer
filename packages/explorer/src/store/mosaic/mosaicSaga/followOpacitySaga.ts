import { call, takeEvery } from 'redux-saga/effects';
import { opacityChanged } from '../../color/actions';
import { contextSaga } from '../../@global/sagas/contextSaga';

/** The slider fades the mosaic on the sky at once; it never rebuilds it. */
export function* followOpacitySaga() {
    const adapter = yield* contextSaga('skyAdapter');
    yield takeEvery(opacityChanged.type, function* (action: ReturnType<typeof opacityChanged>) {
        yield call(adapter.setMosaicOpacity, action.payload);
    });
}
