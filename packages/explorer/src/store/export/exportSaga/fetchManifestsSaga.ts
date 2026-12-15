import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { call } from 'redux-saga/effects';
import type { LevelSource } from '../../../@types/levels/LevelSource';
import type { FrozenExport } from '../../../@types/mosaic/export/job/FrozenExport';
import { withManifests } from '../../mosaic/mosaicSaga/utils/withManifests';
import { EXPORT_FETCH_LANES } from '../exportSaga.constants';
import { inLanesSaga } from './inLanesSaga';

/**
 * Fetches every coadd's manifest at the plan's level, which builds a level the coadd lacks, on the job's `signal`.
 * Returns the job with the manifests in its scene.
 */
export function* fetchManifestsSaga(job: FrozenExport, source: LevelSource, signal: AbortSignal) {
    const manifests: Record<string, LevelManifest> = {};
    const refs = job.scene.cells.flatMap(({ coadds }) => coadds.map(({ ref }) => ref));
    function* fetchManifestSaga(ref: CoaddRef) {
        const manifest: LevelManifest = yield call(
            [source, source.manifest],
            ref,
            job.plan.level,
            signal,
        );
        manifests[ref.fileSetName] = manifest;
    }
    yield* inLanesSaga(refs, EXPORT_FETCH_LANES, fetchManifestSaga);
    const filled: FrozenExport = { ...job, scene: withManifests(job.scene, manifests) };
    return filled;
}
