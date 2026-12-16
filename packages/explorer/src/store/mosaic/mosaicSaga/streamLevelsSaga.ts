import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { buffers, channel } from 'redux-saga';
import type { Channel } from 'redux-saga';
import { call, fork, put, race, select, take } from 'redux-saga/effects';
import type { LevelRequest } from '../../../@types/levels/LevelRequest';
import type { LevelResult } from '../../../@types/levels/LevelResult';
import type { LevelSource } from '../../../@types/levels/LevelSource';
import type { KnownManifests } from '../../../@types/levels/KnownManifests';
import type { ResidentChunks } from '../../../@types/levels/ResidentChunks';
import type { StreamRun } from '../../../@types/levels/StreamRun';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { OkMosaicPlan } from '../../../@types/mosaic/OkMosaicPlan';
import type { MosaicOverlay } from '../../../@types/overlay/MosaicOverlay';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import { chunkId } from '../../../utils/levels/chunkId';
import { chunkKeyOf } from '../../../utils/levels/chunkKeyOf';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectBuildingCoadds } from '../../builds/selectors';
import { selectMosaicDisplay } from '../../@global/selectors/selectMosaicDisplay';
import { CURRENT_WRITERS } from '../../processingRecipe/processingRecipeWriters.constants';
import { viewSettled } from '../../sky/actions';
import { levelEdgesArrived, levelManifestArrived, mosaicProgress, mosaicReady } from '../actions';
import { COARSE_PROGRESS_LEVEL, RESIDENT_CHUNK_LIMIT } from '../mosaicSaga.constants';
import { currentMixSaga } from './currentMixSaga';
import { untilBuildingChangesSaga } from './untilBuildingChangesSaga';
import { levelWants } from './utils/levelWants';
import { nextRequests } from './utils/nextRequests';
import { progressOf } from './utils/progressOf';
import { requestId } from './utils/requestId';
import { touchResident } from './utils/touchResident';
import { waitingCoadds } from './utils/waitingCoadds';
import { wantedFrameChunks } from './utils/wantedFrameChunks';
import { withManifests } from './utils/withManifests';

async function fetchLevel(
    source: LevelSource,
    request: LevelRequest,
    coldBuildLevel: number,
    signal: AbortSignal,
): Promise<LevelResult> {
    if (request.kind === 'manifest')
        return {
            request,
            kind: 'manifest',
            manifest: await source.manifest(request.coadd, coldBuildLevel, signal),
        };
    if (request.kind === 'edges')
        return { request, kind: 'edges', edges: await source.edges(request.coadd, signal) };
    return {
        request,
        kind: 'chunk',
        chunk: await source.chunk(request.coadd, request.key, signal),
    };
}

/** Local contrast as the overlay draws it: the display row's, so the base view is fetched exactly when it is drawn. */
function* drawnContrastSaga() {
    const mix = yield* currentMixSaga();
    const display: MosaicDisplay = yield select(selectMosaicDisplay, mix);
    return display.localContrast;
}

/** One request, its result put on `results`; an aborted request reports nothing, it is no longer wanted. */
function* fetchLevelSaga(
    source: LevelSource,
    request: LevelRequest,
    coldBuildLevel: number,
    signal: AbortSignal,
    results: Channel<LevelResult>,
) {
    let result: LevelResult;
    try {
        result = (yield call(fetchLevel, source, request, coldBuildLevel, signal)) as LevelResult;
    } catch {
        result = { request, kind: 'failed' };
    }
    if (!signal.aborted) yield put(results, result);
}

function abortUnwanted({ inFlight }: StreamRun, wants: LevelRequest[]): void {
    const wanted = new Set(wants.map(requestId));
    for (const [id, abort] of inFlight) {
        if (wanted.has(id)) continue;
        abort.abort();
        inFlight.delete(id);
    }
}

/** Fills the coadd's manifest into the scene the overlay draws, and hands it on to be measured. */
function* manifestArrivedSaga(
    run: StreamRun,
    known: KnownManifests,
    initial: OverlayScene,
    manifest: LevelManifest,
    overlay: MosaicOverlay,
) {
    run.manifests[manifest.coadd.fileSetName] = manifest;
    known.byFileSet[manifest.coadd.fileSetName] = manifest;
    const scene = withManifests(initial, run.manifests);
    yield call(overlay.setScene, scene);
    yield put(levelManifestArrived(manifest));
    return scene;
}

/**
 * Uploads the chunk and evicts the least recently used past the limit, never one in `onScreen` (wanted for
 * the live view: mid-pan it is ahead of the last settled one). A throwing overlay (a lost device) counts
 * as a failure, and the chunk is not fetched again this run.
 */
function* chunkArrivedSaga(
    run: StreamRun,
    resident: ResidentChunks,
    chunk: F16Chunk,
    onScreen: ChunkKey[],
    overlay: MosaicOverlay,
) {
    const id = chunkId(chunk.key);
    try {
        yield call(overlay.uploadLevel, chunk);
        const touched = touchResident(
            resident.ids,
            id,
            RESIDENT_CHUNK_LIMIT,
            new Set(onScreen.map(chunkId)),
        );
        resident.ids = touched.resident;
        if (touched.evicted.length > 0) yield call(overlay.evict, touched.evicted.map(chunkKeyOf));
    } catch {
        run.failed += 1;
        run.finished.add(id);
        yield put(mosaicProgress(progressOf(run)));
        return;
    }
    if (chunk.key.level >= COARSE_PROGRESS_LEVEL) yield put(mosaicProgress(progressOf(run)));
}

/**
 * Streams one scene's float levels coarse to fine for every view a frame draws (`frameViews`: the screen's and
 * local contrast's base view): after every arrival, settled view and processing recipe change it recomputes what is wanted,
 * aborts what no longer is, and starts what fits the lanes (`nextRequests`). A processing recipe edit that leaves the views
 * as they were wants what was wanted already, so it fetches nothing. Cancelling it (a new scene) aborts everything in
 * flight. A settled view, or a build the dev server starts or lands, also aborts what is in flight but no
 * longer first in its lane. `resident` and `known` are shared across runs; `showPlanSaga` has already pruned
 * them to the scene.
 * The view alone picks how fine; coadds waiting on a build have a lane of their own.
 */
export function* streamLevelsSaga(
    initial: OverlayScene,
    resident: ResidentChunks,
    known: KnownManifests,
    { coldBuildLevel, toBuild }: OkMosaicPlan,
) {
    const source = yield* contextSaga('levelSource');
    const overlay = yield* contextSaga('mosaicOverlay');
    const { overlayHost } = yield* contextSaga('skyAdapter');
    if (!source || !overlay) return;
    const run: StreamRun = {
        manifests: {},
        inFlight: new Map(),
        finished: new Set(),
        failed: 0,
        done: 0,
        total: 0,
    };
    const results = channel<LevelResult>(buffers.expanding());
    let scene = initial;
    let view = overlayHost.readView();
    let contrast = yield* drawnContrastSaga();
    let complete = false;
    // Reported: the run's start, each manifest, edges or failure, and a finished run wanting again (a zoom in).
    // Fine chunks are not, as the spec's throttle asks.
    let report = true;
    // Only a settled view or a build starting or landing re-ranks what is in flight: after an arrival, a
    // newly wanted coarse chunk would otherwise abort a fine one mid-download.
    let rerank = false;
    try {
        while (true) {
            const chunks = wantedFrameChunks(scene, view, contrast);
            const wants = levelWants(scene, view, chunks, run, resident.ids);
            const building: string[] = yield select(selectBuildingCoadds);
            const waiting = waitingCoadds(toBuild, run.manifests, building);
            // The first of each lane, as if nothing were in flight: a 202 poll for a coadd that panned
            // away gives its slot to a nearer one, and a coadd that started building keeps one poll.
            abortUnwanted(run, rerank ? nextRequests(wants, new Map(), waiting) : wants);
            rerank = false;
            run.total = run.done + wants.length;
            if (report || complete !== (wants.length === 0))
                yield put(mosaicProgress(progressOf(run)));
            if (wants.length === 0 && !complete) yield put(mosaicReady());
            complete = wants.length === 0;
            report = false;
            for (const request of nextRequests(wants, run.inFlight, waiting)) {
                const abort = new AbortController();
                run.inFlight.set(requestId(request), abort);
                yield fork(fetchLevelSaga, source, request, coldBuildLevel, abort.signal, results);
            }
            const [result, settled, , rebuilt] = (yield race([
                take(results),
                take(viewSettled.type),
                take(CURRENT_WRITERS),
                call(untilBuildingChangesSaga, building),
            ])) as [LevelResult | undefined, unknown, unknown, boolean | undefined];
            if (!result) {
                rerank = Boolean(settled || rebuilt);
                view = overlayHost.readView();
                contrast = yield* drawnContrastSaga();
                continue;
            }
            // Not in flight: aborted after its result was put. Dropped, so a restarted request counts once.
            const id = requestId(result.request);
            if (!run.inFlight.delete(id)) continue;
            run.done += 1;
            if (result.kind !== 'chunk') {
                run.finished.add(id);
                report = true;
            }
            if (result.kind === 'manifest')
                scene = yield* manifestArrivedSaga(run, known, initial, result.manifest, overlay);
            else if (result.kind === 'chunk')
                yield* chunkArrivedSaga(
                    run,
                    resident,
                    result.chunk,
                    wantedFrameChunks(scene, overlayHost.readView(), contrast),
                    overlay,
                );
            else if (result.kind === 'edges')
                yield put(
                    levelEdgesArrived({
                        fileSetName: result.request.coadd.fileSetName,
                        edges: result.edges,
                    }),
                );
            else run.failed += 1;
        }
    } finally {
        for (const abort of run.inFlight.values()) abort.abort();
        results.close();
    }
}
