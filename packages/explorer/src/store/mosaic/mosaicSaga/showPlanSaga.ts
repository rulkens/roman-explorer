import { call, put, select } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { ResidentChunks } from '../../../@types/levels/ResidentChunks';
import type { MosaicPlan } from '../../../@types/mosaic/MosaicPlan';
import { MAX_FLOAT_SKYCELLS } from '../../../utils/mosaic/mosaic.constants';
import { toScene } from '../../../utils/mosaic/toScene';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { mosaicCapped, mosaicCleared, mosaicPreviewsOnly } from '../actions';
import { currentMixSaga } from './currentMixSaga';
import { showPreviewsSaga } from './showPreviewsSaga';
import { streamLevelsSaga } from './streamLevelsSaga';
import { residentInScene } from './utils/residentInScene';

/**
 * Puts a plan on the GPU: previews first, then float levels for up to MAX_FLOAT_SKYCELLS cells while the
 * dev server serves them; a capped or empty plan clears the overlay. `resident` follows every overlay
 * change here, whether or not a stream runs, or a later scene would skip chunks whose textures are gone.
 */
export function* showPlanSaga(plan: MosaicPlan, resident: ResidentChunks) {
    const overlay = yield* contextSaga('mosaicOverlay');
    if (plan.status === 'capped' || plan.tiles.length === 0) {
        if (overlay) yield call(overlay.clear);
        resident.ids = residentInScene(resident.ids, null);
        yield put(plan.status === 'capped' ? mosaicCapped() : mosaicCleared());
        return;
    }
    if (!overlay) return;
    const scene = toScene(plan);
    yield call(overlay.setScene, scene);
    resident.ids = residentInScene(resident.ids, scene);
    // A new selection can change the area's default mix without any display writer.
    const mix = yield* currentMixSaga();
    const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
    yield call(overlay.setDisplay, display);
    yield call(showPreviewsSaga, overlay, scene);
    const levelSource = yield* contextSaga('levelSource');
    if (!levelSource || plan.tiles.length > MAX_FLOAT_SKYCELLS) yield put(mosaicPreviewsOnly());
    else yield call(streamLevelsSaga, scene, resident);
}
