import { call, select, takeEvery } from 'redux-saga/effects';
import type { ClipInspect } from '../../../@types/overlay/histogram/ClipInspect';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { CLIP_WRITERS } from '../mosaicSaga.constants';
import { selectShownClip } from '../selectors/selectShownClip';

/** The clip overlay follows the pins and the hovered side: a redraw on the GPU, never an upload. */
export function* followClipInspectSaga() {
    yield takeEvery(CLIP_WRITERS, function* () {
        // Read per action: a lost device takes the overlay out of the context.
        const overlay = yield* contextSaga('mosaicOverlay');
        if (!overlay) return;
        const shown: ClipInspect = yield select(selectShownClip);
        yield call(overlay.setInspect, shown);
    });
}
