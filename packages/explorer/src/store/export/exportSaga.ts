import { call, put, race, take } from 'redux-saga/effects';
import type { ExportTarget } from '../../@types/mosaic/export/files/ExportTarget';
import type { ExportRun } from '../../@types/mosaic/export/job/ExportRun';
import type { TileReader } from '../../@types/mosaic/export/TileReader';
import { STAGE_CHANNELS } from '../../utils/mosaic/export/export.constants';
import { contextSaga } from '../@global/sagas/contextSaga';
import {
    exportCancelled,
    exportCancelRequested,
    exportFailed,
    exportFinished,
    exportFinishing,
    exportOpening,
    exportRequested,
    exportStarted,
} from './actions';
import { EXPORT_FAILED_PREFIX } from './exportSaga.constants';
import { fetchManifestsSaga } from './exportSaga/fetchManifestsSaga';
import { freezeExportSaga } from './exportSaga/freezeExportSaga';
import { openFilesSaga } from './exportSaga/openFilesSaga';
import { renderBandSaga } from './exportSaga/renderBandSaga';
import { writeBandSaga } from './exportSaga/writeBandSaga';
import { exportTileCount } from './exportSaga/utils/exportTileCount';

/**
 * One export: freeze, pick, open, then band by band and stage by stage render and write, then close. Whatever ends
 * it, `finally` aborts the fetches and destroys the reader, and unless every file closed, the target removes all it
 * created. A cancel lands here as the race's cancellation of this task.
 */
function* runExportSaga() {
    const exportFiles = yield* contextSaga('exportFiles');
    const openTileReader = yield* contextSaga('openTileReader');
    const source = yield* contextSaga('levelSource');
    if (!exportFiles || !openTileReader || !source) return;
    const run: ExportRun = {
        controller: new AbortController(),
        target: null,
        reader: null,
        sinks: {},
        resident: [],
        done: 0,
        finished: false,
    };
    try {
        const frozen = yield* freezeExportSaga();
        const { plan } = frozen;
        const target: ExportTarget | null = yield call(
            [exportFiles, exportFiles.pick],
            plan.format,
            plan.baseName,
        );
        if (!target) {
            yield put(exportCancelled());
            return;
        }
        run.target = target;
        yield put(exportOpening());
        // Nothing before exportStarted can be cancelled (the UI offers Cancel on a running job), so a pending open
        // never resolves into a stream or a device that no one releases; what follows is abortable.
        yield* openFilesSaga(run, target, frozen);
        const reader: TileReader = yield call(openTileReader);
        run.reader = reader;
        const coadds = frozen.scene.cells.flatMap((cell) => cell.coadds).length;
        yield put(exportStarted({ total: exportTileCount(plan), coadds }));
        const job = yield* fetchManifestsSaga(frozen, source, run.controller.signal);
        const [width, height] = plan.frame.size;
        const buffer = new Uint16Array(
            width * Math.min(plan.tilePx, height) * STAGE_CHANNELS.composite,
        );
        for (let y = 0; y < height; y += plan.tilePx)
            for (const stage of plan.stages) {
                const band = yield* renderBandSaga(run, job, source, reader, stage, y, buffer);
                yield* writeBandSaga(run.sinks, job.encoder.place({ stage, y, block: band }));
            }
        const { delivery } = target;
        yield put(exportFinishing({ delivery }));
        const files: string[] = yield call([target, target.finish]);
        run.finished = true;
        yield put(exportFinished({ target: target.name, files, delivery }));
    } finally {
        run.controller.abort();
        try {
            if (run.target && !run.finished) yield call([run.target, run.target.abort]);
        } finally {
            run.reader?.destroy();
        }
    }
}

/**
 * Runs one export per request, raced against the person's cancel. A throw anywhere in it, the source's or the GPU's,
 * fails the job with that reason in plain words; the saga then waits for the next request.
 */
export function* exportSaga() {
    while (true) {
        yield take(exportRequested.type);
        try {
            const [, cancel] = (yield race([
                call(runExportSaga),
                take(exportCancelRequested.type),
            ])) as [unknown, unknown];
            // The cancelled task's finally may still be removing files: the line says what will be, not what is.
            if (cancel) yield put(exportCancelled());
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            yield put(exportFailed({ message: `${EXPORT_FAILED_PREFIX}${reason}` }));
        }
    }
}
