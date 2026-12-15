import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import { LEVEL_COUNT } from '@roman-explorer/data/utils/levels/levels.constants';
import type { OverlayScene } from '../../../../@types/overlay/OverlayScene';
import type { OverlayView } from '../../../../@types/overlay/OverlayView';
import { targetLevel } from '../../../../utils/levels/targetLevel';
import { visibleChunks } from '../../../../utils/levels/visibleChunks';
import { nearestFirst } from '../../../../utils/mosaic/nearestFirst';

/**
 * Every on-screen chunk to fetch: coarsest level first, the coadds nearest the view centre first (so a cold fine
 * level builds nearest first) and each one's chunks centre outwards, down to one target for the whole view (the
 * finest any coadd needs), so loaded neighbours never meet at two levels.
 */
export function wantedChunks(scene: OverlayScene, view: OverlayView): ChunkKey[] {
    const manifests = nearestFirst(scene.cells, view.centre)
        .flatMap(({ coadds }) => coadds)
        .flatMap(({ manifest }) => (manifest ? [manifest] : []));
    const target = Math.min(...manifests.map((manifest) => targetLevel(manifest, view)));
    const keys: ChunkKey[] = [];
    for (let level = LEVEL_COUNT - 1; level >= target; level--) {
        for (const manifest of manifests) {
            if (level < manifest.levels) keys.push(...visibleChunks(manifest, view, level));
        }
    }
    return keys;
}
