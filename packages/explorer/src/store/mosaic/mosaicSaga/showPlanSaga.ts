import { call, fork, put, select } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { KnownManifests } from '../../../@types/levels/KnownManifests';
import type { ResidentChunks } from '../../../@types/levels/ResidentChunks';
import type { MosaicPlan } from '../../../@types/mosaic/MosaicPlan';
import { chunkKeyOf } from '../../../utils/levels/chunkKeyOf';
import { areaCoadds } from '../../../utils/mosaic/areaCoadds';
import { planCoadds } from '../../../utils/mosaic/planCoadds';
import { recordsInArea } from '../../../utils/mosaic/recordsInArea';
import { toScene } from '../../../utils/mosaic/toScene';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { followBuildsSaga } from '../../builds/followBuildsSaga';
import { mosaicCapped, mosaicCleared, mosaicReady } from '../actions';
import { currentMixSaga } from './currentMixSaga';
import { currentSkycellsSaga } from './currentSkycellsSaga';
import { streamLevelsSaga } from './streamLevelsSaga';
import { chunksFinerThan } from './utils/chunksFinerThan';
import { residentInScene } from './utils/residentInScene';
import { withManifests } from './utils/withManifests';

/**
 * Puts a plan on the GPU: its float levels down to its `finestLevel`, when the dev server serves them; a
 * capped or empty plan clears the overlay. Its striped skycells go to the sky adapter's hatch, whatever
 * the overlay. `resident` follows every overlay change here, whether or not a stream runs, or a later
 * scene would skip chunks whose textures are gone. `known` keeps the manifests of the area's coadds,
 * filters off included, so the scene draws their floats at once. The builds of the coadds a
 * full-resolution scene streams are followed for its life; any other scene watches none.
 */
export function* showPlanSaga(plan: MosaicPlan, resident: ResidentChunks, known: KnownManifests) {
    const adapter = yield* contextSaga('skyAdapter');
    // Before the empty branch: an all-striped plan has no tiles and must still stripe.
    yield call(adapter.setStripes, plan.status === 'ok' ? plan.striped : []);
    const overlay = yield* contextSaga('mosaicOverlay');
    const levelSource = yield* contextSaga('levelSource');
    const streams = Boolean(overlay && levelSource);
    // A preview scene expects build-previews to have built its levels (a seed older than a
    // LEVEL_MANIFEST_VERSION bump breaks that), and may hold more coadds than the progress stream takes.
    const builds = streams && plan.status === 'ok' && plan.finestLevel === 0;
    const watched = builds ? planCoadds(plan).map(({ fileSetName }) => fileSetName) : [];
    yield fork(followBuildsSaga, watched);
    if (plan.status === 'capped' || plan.tiles.length === 0) {
        if (overlay) yield call(overlay.clear);
        resident.ids = residentInScene(resident.ids, null);
        known.byFileSet = {};
        yield put(plan.status === 'capped' ? mosaicCapped() : mosaicCleared());
        return;
    }
    if (!overlay) return;
    const planned = toScene(plan);
    const area = areaCoadds(yield* currentSkycellsSaga());
    known.byFileSet = recordsInArea(known.byFileSet, area);
    const scene = withManifests(planned, known.byFileSet);
    yield call(overlay.setScene, scene);
    // setScene keeps a coadd's textures at every level; a plan from a coarser level would draw its stale fine ones
    // beside coarse neighbours, so they go.
    const kept = residentInScene(resident.ids, scene);
    const finer = chunksFinerThan(kept, plan.finestLevel);
    if (finer.length > 0) yield call(overlay.evict, finer.map(chunkKeyOf));
    resident.ids = kept.filter((id) => !finer.includes(id));
    // A new selection can change the area's default mix without any display writer.
    const mix = yield* currentMixSaga();
    const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
    yield call(overlay.setDisplay, display);
    if (!streams) yield put(mosaicReady());
    else yield call(streamLevelsSaga, scene, resident, known, plan.finestLevel);
}
