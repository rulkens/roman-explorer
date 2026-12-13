import type { LayerParams } from '../../../@types/overlay/LayerParams';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { visibleChunks } from '../../../utils/levels/visibleChunks';
import type { DrawPlan } from '../@types/DrawPlan';
import type { DrawSource } from '../@types/DrawSource';
import { chunkId } from '../../../utils/levels/chunkId';
import { drawableLevel } from './drawableLevel';
import { previewId } from './previewId';

/**
 * One source per cell × layer: the finest level whose visible chunks are all resident once the layer is
 * measured, else the cell's preview if it is resident, else nothing. A coadd whose filter has no layer draws nothing.
 * Each source lands in its layer's colour group, previews included: a group sums in one pass. The luminance layer's
 * sources land in `luminance`.
 */
export function planDraws(
    scene: OverlayScene,
    view: OverlayView,
    layers: LayerParams[],
    isResident: (id: string) => boolean,
): DrawPlan {
    const numbered = layers.flatMap((l) => (l.group === 'luminance' ? [] : [l.group]));
    const groups: DrawSource[][] = Array.from({ length: Math.max(-1, ...numbered) + 1 }, () => []);
    const luminance: DrawSource[] = [];
    for (const cell of scene.cells)
        for (const coadd of cell.coadds) {
            const { filter, manifest } = coadd;
            const layer = layers.find((l) => l.filter === filter);
            if (!layer) continue;
            const pass = layer.group === 'luminance' ? luminance : groups[layer.group];
            if (layer.measured && manifest) {
                const visible = Array.from({ length: manifest.levels }, (_, level) =>
                    visibleChunks(manifest, view, level),
                );
                const level = drawableLevel(visible, (key) => isResident(chunkId(key)));
                if (level !== null) {
                    for (const key of visible[level])
                        pass.push({ id: chunkId(key), coadd, cell, chunk: { key, manifest } });
                    continue;
                }
            }
            const id = previewId(cell.name, filter);
            if (isResident(id)) pass.push({ id, coadd, cell, chunk: null });
        }
    return { groups, luminance };
}
