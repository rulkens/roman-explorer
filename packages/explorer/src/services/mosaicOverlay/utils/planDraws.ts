import type { LayerParams } from '../../../@types/overlay/LayerParams';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { visibleChunks } from '../../../utils/levels/visibleChunks';
import type { DrawPlan } from '../@types/DrawPlan';
import type { DrawSource } from '../@types/DrawSource';
import { chunkId } from '../../../utils/levels/chunkId';
import { drawableLevel } from './drawableLevel';

/**
 * One source per cell × layer: the finest level whose visible chunks are all resident once the layer is
 * measured, else nothing. A coadd whose filter has no layer draws nothing.
 * Each source lands in its layer's colour group (one of the display's `groupCount`): a group sums
 * in one pass.
 */
export function planDraws(
    scene: OverlayScene,
    view: OverlayView,
    layers: LayerParams[],
    groupCount: number,
    isResident: (id: string) => boolean,
): DrawPlan {
    const groups: DrawSource[][] = Array.from({ length: groupCount }, () => []);
    for (const coadd of scene.cells.flatMap(({ coadds }) => coadds)) {
        const { filter, manifest } = coadd;
        const layer = layers.find((l) => l.filter === filter);
        if (!layer) continue;
        if (!layer.measured || !manifest) continue;
        const visible = Array.from({ length: manifest.levels }, (_, level) =>
            visibleChunks(manifest, view, level),
        );
        const level = drawableLevel(visible, (key) => isResident(chunkId(key)));
        if (level === null) continue;
        for (const key of visible[level])
            groups[layer.group].push({ id: chunkId(key), coadd, chunk: { key, manifest } });
    }
    return { groups };
}
