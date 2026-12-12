import { call, select, takeEvery } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../color/selectors';
import { DISPLAY_WRITERS } from '../mosaicSaga.constants';

/** A display setting restyles the mosaic on the sky at once; it never rebuilds it. */
export function* followDisplaySaga() {
    const adapter = yield* contextSaga('skyAdapter');
    yield takeEvery(DISPLAY_WRITERS, function* () {
        const display: MosaicDisplay = yield select(selectMosaicDisplay);
        yield call(adapter.setMosaicOpacity, display.opacity);
    });
}
