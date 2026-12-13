import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import { all, call, cancelled, put } from 'redux-saga/effects';
import type { MosaicProgress } from '../../../@types/mosaic/MosaicProgress';
import type { GreyImage } from '../../../@types/overlay/GreyImage';
import type { MosaicOverlay } from '../../../@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import { fetchPreviewGrey } from '../../../services/previewCache/previewCache';
import { mosaicProgress } from '../actions';
import { PREVIEW_CONCURRENCY } from '../mosaicSaga.constants';
import { progressOf } from './utils/progressOf';

function* uploadPreviewSaga(
    overlay: MosaicOverlay,
    cell: string,
    filter: FilterId,
    coadd: CoaddRef,
    run: MosaicProgress,
    signal: AbortSignal,
) {
    try {
        const grey = (yield call(fetchPreviewGrey, coadd, signal)) as GreyImage;
        yield call(overlay.uploadPreview, cell, filter, grey);
    } catch {
        if (signal.aborted) return;
        run.failed += 1;
    }
    run.done += 1;
    yield put(mosaicProgress(progressOf(run)));
}

/**
 * Every cell's preview in every mixed filter onto the GPU, PREVIEW_CONCURRENCY at a time, counted in the mosaic's
 * progress. A cancel aborts the fetches.
 */
export function* showPreviewsSaga(overlay: MosaicOverlay, scene: OverlayScene) {
    const previews = scene.cells.flatMap((cell) =>
        cell.coadds.map((coadd) => ({ cell: cell.name, coadd })),
    );
    const run: MosaicProgress = { done: 0, total: previews.length, failed: 0 };
    const abort = new AbortController();
    try {
        yield put(mosaicProgress(progressOf(run)));
        const queue = [...previews];
        function* workerSaga() {
            for (let next = queue.shift(); next; next = queue.shift()) {
                const { cell, coadd } = next;
                yield call(
                    uploadPreviewSaga,
                    overlay,
                    cell,
                    coadd.filter,
                    coadd.ref,
                    run,
                    abort.signal,
                );
            }
        }
        yield all(Array.from({ length: PREVIEW_CONCURRENCY }, () => call(workerSaga)));
    } finally {
        if ((yield cancelled()) as boolean) abort.abort();
    }
}
