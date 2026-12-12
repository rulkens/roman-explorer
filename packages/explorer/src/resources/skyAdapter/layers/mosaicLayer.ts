import A from 'aladin-lite';
import type { AladinImage, AladinInstance } from 'aladin-lite';
import type { MosaicTile } from '../../../@types/mosaic/MosaicTile';
import { MOSAIC_LAYER_PREFIX } from './mosaicLayer.constants';

export type MosaicLayer = {
    show(tiles: MosaicTile[], opacity: number): Promise<void>;
    setOpacity(opacity: number): void;
    clear(): void;
};

type Placed = { layer: string; image: AladinImage; url: string };

export function createMosaicLayer(aladin: AladinInstance): MosaicLayer {
    let placed: Placed[] = [];
    let counter = 0;
    let opacity = 1;
    let queued = false;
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
                            const image = A.image(url, {
                                name: tile.name,
                                imgFormat: 'png',
                                wcs: tile.wcs,
                                opacity,
                                successCallback: () => resolve(),
                                errorCallback: () => resolve(),
                            });
                            aladin.setOverlayImageLayer(image, layer);
                            placed.push({ layer, image, url });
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
            for (const { layer, url } of placed) {
                aladin.removeImageLayer(layer);
                URL.revokeObjectURL(url);
            }
            placed = [];
        },
    };
}
