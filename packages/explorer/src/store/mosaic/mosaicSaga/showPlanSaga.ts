import { call, fork, put, select } from 'redux-saga/effects';
import type { MosaicDisplay } from '../../../@types/mosaic/MosaicDisplay';
import type { KnownManifests } from '../../../@types/levels/KnownManifests';
import type { ResidentChunks } from '../../../@types/levels/ResidentChunks';
import type { MosaicPlan } from '../../../@types/mosaic/MosaicPlan';
import { chunkKeyOf } from '../../../utils/levels/chunkKeyOf';
import { areaCoadds } from '../../../utils/mosaic/areaCoadds';
import { recordsInArea } from '../../../utils/mosaic/recordsInArea';
import { toScene } from '../../../utils/mosaic/toScene';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { watchBuildsSaga } from '../../builds/watchBuildsSaga';
import { mosaicCapped, mosaicCleared, mosaicReady } from '../actions';
import { currentMixSaga } from './currentMixSaga';
import { currentSkycellsSaga } from './currentSkycellsSaga';
import { followStripesSaga } from './followStripesSaga';
import { streamLevelsSaga } from './streamLevelsSaga';
import { chunksFinerThan } from './utils/chunksFinerThan';
import { residentInScene } from './utils/residentInScene';
import { withManifests } from './utils/withManifests';

/**
 * Puts a plan on the GPU: its float levels down to its `finestLevel`, when the dev server serves them; a
 * capped or empty plan clears the overlay. Its striped skycells go to the sky adapter's hatch until they
 * land, whatever the overlay, and the builds of its `toBuild` are followed, both for the scene's life.
 * `resident` follows every overlay change here, whether or not a stream runs, or a later scene would skip
 * chunks whose textures are gone. `known` keeps the manifests of the area's coadds, filters off included,
 * so the scene draws their floats at once.
 */
export function* showPlanSaga(plan: MosaicPlan, resident: ResidentChunks, known: KnownManifests) {
    // Before the capped / empty branch, so a new selection clears the last one's stripes and builds.
    yield fork(followStripesSaga, plan, known);
    const overlay = yield* contextSaga('mosaicOverlay');
    const levelSource = yield* contextSaga('levelSource');
    const streams = Boolean(overlay && levelSource);
    yield fork(watchBuildsSaga, streams ? plan : null, known);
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
