import type { Task } from 'redux-saga';
import { call, cancel, fork, race, select, take } from 'redux-saga/effects';
import { MAX_PROGRESS_COADDS } from '@roman-explorer/data/devServer/levels.constants';
import type { KnownManifests } from '../../@types/levels/KnownManifests';
import type { MosaicPlan } from '../../@types/mosaic/MosaicPlan';
import type { BuildsState } from '../../@types/store/BuildsState';
import { buildsSettled } from '../../utils/levels/build/buildsSettled';
import { watchedBuilds } from '../../utils/mosaic/watchedBuilds';
import { contextSaga } from '../@global/sagas/contextSaga';
import { viewSettled } from '../sky/actions';
import { buildArrived } from './actions';
import { followBuildsSaga } from './followBuildsSaga';
import { selectBuilds } from './selectors';

/** Returns once every one of `watched` has settled in the builds slice. */
function* untilSettledSaga(watched: string[]) {
    while (true) {
        const builds: BuildsState = yield select(selectBuilds);
        if (buildsSettled(builds, watched)) return;
        yield take(buildArrived.type);
    }
}

/**
 * Follows the builds of a plan's `watchedBuilds` for the life of the scene that forked it. It picks again when
 * the view settles, or once every followed build has settled, and follows anew only when the pick changed. An
 * unchanged pick that has all settled waits for the view alone, so an all-failed set never spins. A capped
 * plan, or none (nothing streams, so nothing builds), watches none and ends.
 */
export function* watchBuildsSaga(plan: MosaicPlan | null, known: KnownManifests) {
    const { overlayHost } = yield* contextSaga('skyAdapter');
    let watched: string[] | null = null;
    let follow: Task | null = null;
    while (true) {
        const centre = overlayHost.readView().centre;
        const next =
            plan?.status === 'ok'
                ? watchedBuilds(plan, centre, known.byFileSet, MAX_PROGRESS_COADDS)
                : [];
        const changed = watched?.join() !== next.join();
        if (changed) {
            if (follow) yield cancel(follow);
            watched = next;
            follow = (yield fork(followBuildsSaga, watched)) as Task;
        }
        // Nothing to follow stays so: landed manifests never unland.
        if (next.length === 0) return;
        const builds: BuildsState = yield select(selectBuilds);
        if (!changed && buildsSettled(builds, next)) yield take(viewSettled.type);
        else yield race([take(viewSettled.type), call(untilSettledSaga, next)]);
    }
}
