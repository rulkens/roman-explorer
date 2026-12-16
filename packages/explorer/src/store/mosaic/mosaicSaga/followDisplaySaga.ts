import { call, select, takeEvery } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { DISPLAY_WRITERS } from '../mosaicSaga.constants';
import { currentMixSaga } from './currentMixSaga';

/** A display setting restyles the mosaic on the GPU at once, uniforms only; it never refetches. */
export function* followDisplaySaga() {
    yield takeEvery(DISPLAY_WRITERS, function* () {
        // Read per action: a lost device takes the overlay out of the context.
        const overlay = yield* contextSaga('mosaicOverlay');
        if (!overlay) return;
        const mix = yield* currentMixSaga();
        const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
        yield call(overlay.setDisplay, display);
    });
}
