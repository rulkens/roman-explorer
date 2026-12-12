import A from 'aladin-lite';
import type { AladinInstance } from 'aladin-lite';
import { MOSAIC_LAYER_PREFIX } from './mosaicLayer.constants';
import type { MosaicLayer } from '../../../@types/layers/MosaicLayer';
import type { PlacedImage } from '../../../@types/layers/PlacedImage';

export function createMosaicLayer(aladin: AladinInstance): MosaicLayer {
    let placed: PlacedImage[] = [];
    let counter = 0;
    let opacity = 1;
    let queued = false;
    // Aladin registers a layer (and so can only remove it) a microtask after its success callback, and
    // never when the load failed. A macrotask later is past that gap, and the removal is harmless if nothing is there.
    const removeSoon = (layer: string) => setTimeout(() => aladin.removeImageLayer(layer));
    return {
        // Resolves once Aladin has loaded (or refused) every tile, so batches queue behind each other.
        show(tiles, initial) {
            opacity = initial;
            return Promise.all(
                tiles.map(
                    (tile) =>
                        new Promise<void>((resolve) => {
                            const url = URL.createObjectURL(tile.image);
                            const layer = `${MOSAIC_LAYER_PREFIX}${counter++}`;
                            const settle = () => {
                                entry.settled = true;
                                URL.revokeObjectURL(url);
                                if (entry.stale) removeSoon(layer);
                                resolve();
                            };
                            const image = A.image(url, {
                                name: tile.name,
                                imgFormat: 'png',
                                wcs: tile.wcs,
                                opacity,
                                successCallback: settle,
                                errorCallback: settle,
                            });
                            aladin.setOverlayImageLayer(image, layer);
                            // Callbacks fire later, so `entry` exists by then.
                            const entry: PlacedImage = {
                                layer,
                                image,
                                settled: false,
                                stale: false,
                            };
                            placed.push(entry);
                        }),
                ),
            ).then(() => undefined);
        },
        // A slider drag fires per pixel; one write per frame is plenty for up to 64 layers.
        setOpacity(next) {
            opacity = next;
            if (queued) return;
            queued = true;
            requestAnimationFrame(() => {
                queued = false;
                for (const { image } of placed) image.setOpacity(opacity);
            });
        },
        clear() {
            // removeImageLayer returns nothing (only Aladin's internal view reports a miss), so
            // always mark stale and remove; a double remove is a no-op.
            for (const entry of placed) {
                entry.stale = true;
                aladin.removeImageLayer(entry.layer);
                if (entry.settled) removeSoon(entry.layer);
            }
            placed = [];
        },
    };
}
