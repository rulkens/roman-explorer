import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import { LEVEL_COUNT } from '@roman-explorer/data/utils/levels/levels.constants';
import type { OverlayScene } from '../../../../@types/overlay/OverlayScene';
import type { OverlayView } from '../../../../@types/overlay/OverlayView';
import { targetLevel } from '../../../../utils/levels/targetLevel';
import { visibleChunks } from '../../../../utils/levels/visibleChunks';

/** Every on-screen chunk to fetch: coarsest level first across all coadds, each down to its own target, centre outwards. */
export function wantedChunks(scene: OverlayScene, view: OverlayView): ChunkKey[] {
    const wanted = scene.cells
        .flatMap(({ coadds }) => coadds)
        .flatMap(({ manifest }) =>
            manifest ? [{ manifest, target: targetLevel(manifest, view) }] : [],
        );
    const keys: ChunkKey[] = [];
    for (let level = LEVEL_COUNT - 1; level >= 0; level--) {
        for (const { manifest, target } of wanted) {
            if (level >= target && level < manifest.levels)
                keys.push(...visibleChunks(manifest, view, level));
        }
    }
    return keys;
}
