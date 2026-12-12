import type { LayerParams } from '../../../@types/overlay/LayerParams';
import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { visibleChunks } from '../../../utils/levels/visibleChunks';
import type { DrawSource } from '../@types/DrawSource';
import { chunkId } from '../../../utils/levels/chunkId';
import { drawableLevel } from './drawableLevel';
import { previewId } from './previewId';

/**
 * One source per cell × layer: the finest level whose visible chunks are all resident once the layer is
 * measured, else the cell's preview if it is resident, else nothing. A coadd whose filter has no layer draws nothing.
 */
export function planDraws(
    scene: OverlayScene,
    view: OverlayView,
    layers: LayerParams[],
    isResident: (id: string) => boolean,
): DrawSource[] {
    return scene.cells.flatMap((cell) =>
        cell.coadds.flatMap((coadd): DrawSource[] => {
            const { filter, manifest } = coadd;
            const layer = layers.find((l) => l.filter === filter);
            if (!layer) return [];
            if (layer.measured && manifest) {
                const visible = Array.from({ length: manifest.levels }, (_, level) =>
                    visibleChunks(manifest, view, level),
                );
                const level = drawableLevel(visible, (key) => isResident(chunkId(key)));
                if (level !== null)
                    return visible[level].map((key) => ({
                        id: chunkId(key),
                        coadd,
                        cell,
                        chunk: { key, manifest },
                    }));
            }
            const id = previewId(cell.name, filter);
            return isResident(id) ? [{ id, coadd, cell, chunk: null }] : [];
        }),
    );
}
