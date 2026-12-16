import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FrameView } from '../../../@types/overlay/frame/FrameView';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import { windowView } from '../../display/frame/windowView';
import { chunkId } from '../../levels/chunkId';
import { visibleChunks } from '../../levels/visibleChunks';

/** Every chunk of `level` the frame views touch, for coadds of `filters`, each once, in the order first touched. */
export function exportChunks(
    scene: OverlayScene,
    frameViews: FrameView[],
    level: number,
    filters: FilterId[],
): ChunkKey[] {
    const manifests = scene.cells
        .flatMap(({ coadds }) => coadds)
        .flatMap(({ filter, manifest }) =>
            manifest && filters.includes(filter) ? [manifest] : [],
        );
    const keys = new Map<string, ChunkKey>();
    for (const { view, window } of frameViews) {
        const covered = windowView(view, window);
        for (const manifest of manifests) {
            for (const key of visibleChunks(manifest, covered, level)) keys.set(chunkId(key), key);
        }
    }
    return [...keys.values()];
}
