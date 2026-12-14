import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LevelRequest } from '../../../../@types/levels/LevelRequest';
import type { StreamRun } from '../../../../@types/levels/StreamRun';
import type { OverlayScene } from '../../../../@types/overlay/OverlayScene';
import type { OverlayView } from '../../../../@types/overlay/OverlayView';
import { chunkId } from '../../../../utils/levels/chunkId';
import { nearestFirst } from '../../../../utils/mosaic/nearestFirst';
import { requestId } from './requestId';

/**
 * Everything the run still has to fetch, most wanted first: every coadd's manifest, cells nearest the
 * view first, then edges of coadds whose manifest arrived (the server has none before), then `chunks`
 * (from `wantedChunks`, so only coadds with a manifest) not already `resident` (chunk ids), each once: two views
 * want many of the same chunks, and a request listed twice would start twice.
 */
export function levelWants(
    scene: OverlayScene,
    view: OverlayView,
    chunks: ChunkKey[],
    run: StreamRun,
    resident: readonly string[],
): LevelRequest[] {
    const coadds = nearestFirst(scene.cells, view.centre).flatMap(({ coadds }) => coadds);
    const refs = new Map(coadds.map(({ ref }) => [ref.fileSetName, ref]));
    const uploaded = new Set(resident);
    const wants: LevelRequest[] = [
        ...coadds.map(({ ref }): LevelRequest => ({ kind: 'manifest', coadd: ref })),
        ...coadds
            .filter(({ ref }) => run.manifests[ref.fileSetName])
            .map(({ ref }): LevelRequest => ({ kind: 'edges', coadd: ref })),
        ...[...new Map(chunks.map((key) => [chunkId(key), key])).values()]
            .filter((key) => !uploaded.has(chunkId(key)))
            .map((key): LevelRequest => ({
                kind: 'chunk',
                coadd: refs.get(key.fileSetName)!,
                key,
            })),
    ];
    return wants.filter((request) => !run.finished.has(requestId(request)));
}
