import { call, select, takeEvery } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { DISPLAY_WRITERS } from '../mosaicSaga.constants';
import { currentMixSaga } from './currentMixSaga';

/** A display setting restyles the mosaic on the sky at once; it never rebuilds it. */
export function* followDisplaySaga() {
    const adapter = yield* contextSaga('skyAdapter');
    yield takeEvery(DISPLAY_WRITERS, function* () {
        const mix = yield* currentMixSaga();
        const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
        yield call(adapter.setMosaicOpacity, display.opacity);
    });
}
