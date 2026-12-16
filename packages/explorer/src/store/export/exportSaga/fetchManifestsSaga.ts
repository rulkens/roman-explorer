import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { call, put } from 'redux-saga/effects';
import type { LevelSource } from '../../../@types/levels/LevelSource';
import type { FrozenExport } from '../../../@types/mosaic/export/job/FrozenExport';
import { withManifests } from '../../mosaic/mosaicSaga/utils/withManifests';
import { exportPrepared } from '../actions';
import { EXPORT_FETCH_LANES } from '../exportSaga.constants';
import { inLanesSaga } from './inLanesSaga';

/**
 * Fetches every coadd's manifest once it holds the plan's level, so the server builds every one it lacks before the
 * first tile (BUILD_LIMIT at a time) and no tile waits on a build. Puts the count ready as each lands. Returns the
 * job with the manifests in its scene.
 */
export function* fetchManifestsSaga(job: FrozenExport, source: LevelSource, signal: AbortSignal) {
    const manifests: Record<string, LevelManifest> = {};
    const refs = job.scene.cells.flatMap(({ coadds }) => coadds.map(({ ref }) => ref));
    function* fetchManifestSaga(ref: CoaddRef) {
        const manifest: LevelManifest = yield call(
            [source, source.builtManifest],
            ref,
            job.plan.level,
            signal,
        );
        manifests[ref.fileSetName] = manifest;
        yield put(exportPrepared({ ready: Object.keys(manifests).length }));
    }
    yield* inLanesSaga(refs, EXPORT_FETCH_LANES, fetchManifestSaga);
    const filled: FrozenExport = { ...job, scene: withManifests(job.scene, manifests) };
    return filled;
}
