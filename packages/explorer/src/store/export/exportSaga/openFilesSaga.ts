import { call } from 'redux-saga/effects';
import type { ExportTarget } from '../../../@types/mosaic/export/files/ExportTarget';
import type { FileSink } from '../../../@types/mosaic/export/files/FileSink';
import type { ExportJob } from '../../../@types/mosaic/export/job/ExportJob';
import type { ExportRun } from '../../../@types/mosaic/export/job/ExportRun';
import { writeBandSaga } from './writeBandSaga';

/** Opens every file the encoder plans (preallocated) and writes its fixed bytes. */
export function* openFilesSaga(run: ExportRun, target: ExportTarget, job: ExportJob) {
    for (const { name, size, fixed } of job.encoder.files) {
        const sink: FileSink = yield call([target, target.open], name, size);
        run.sinks[name] = sink;
        yield* writeBandSaga(
            run.sinks,
            fixed.map((placement) => ({ ...placement, file: name })),
        );
    }
}
