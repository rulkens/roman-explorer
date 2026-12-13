import { call, put, select } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { KnownManifests } from '../../../@types/levels/KnownManifests';
import type { ResidentChunks } from '../../../@types/levels/ResidentChunks';
import type { MosaicPlan } from '../../../@types/mosaic/MosaicPlan';
import { areaCoadds } from '../../../utils/mosaic/areaCoadds';
import { recordsInArea } from '../../../utils/mosaic/recordsInArea';
import { streamsFloats } from '../../../utils/mosaic/streamsFloats';
import { toScene } from '../../../utils/mosaic/toScene';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { mosaicCapped, mosaicCleared, mosaicPreviewsOnly } from '../actions';
import { currentMixSaga } from './currentMixSaga';
import { currentSkycellsSaga } from './currentSkycellsSaga';
import { showPreviewsSaga } from './showPreviewsSaga';
import { streamLevelsSaga } from './streamLevelsSaga';
import { residentInScene } from './utils/residentInScene';
import { withManifests } from './utils/withManifests';

/**
 * Puts a plan on the GPU: previews first, then float levels when it streams them (streamsFloats) and the
 * dev server serves them; a capped or empty plan clears the overlay. `resident` follows every overlay
 * change here, whether or not a stream runs, or a later scene would skip chunks whose textures are gone.
 * `known` keeps the manifests of the area's coadds, filters off included, so the scene draws their floats at once: a coadd
 * without its manifest falls back to a preview levelled without a histogram, which renders black.
 */
export function* showPlanSaga(plan: MosaicPlan, resident: ResidentChunks, known: KnownManifests) {
    const overlay = yield* contextSaga('mosaicOverlay');
    if (plan.status === 'capped' || plan.tiles.length === 0) {
        if (overlay) yield call(overlay.clear);
        resident.ids = residentInScene(resident.ids, null);
        known.byFileSet = {};
        yield put(plan.status === 'capped' ? mosaicCapped() : mosaicCleared());
        return;
    }
    if (!overlay) return;
    const planned = toScene(plan);
    const area = areaCoadds(plan, yield* currentSkycellsSaga());
    known.byFileSet = recordsInArea(known.byFileSet, area);
    const scene = withManifests(planned, known.byFileSet);
    yield call(overlay.setScene, scene);
    resident.ids = residentInScene(resident.ids, scene);
    // A new selection can change the area's default mix without any display writer.
    const mix = yield* currentMixSaga();
    const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
    yield call(overlay.setDisplay, display);
    yield call(showPreviewsSaga, overlay, scene);
    const levelSource = yield* contextSaga('levelSource');
    if (!levelSource || !streamsFloats(plan)) yield put(mosaicPreviewsOnly());
    else yield call(streamLevelsSaga, scene, resident, known);
}
