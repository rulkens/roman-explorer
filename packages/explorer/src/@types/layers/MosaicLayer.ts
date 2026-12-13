import type { MosaicTile } from '../mosaic/MosaicTile';

/**
 * The sky layer holding the composed mosaic tiles, each placed as an Aladin image layer.
 * `show` resolves once Aladin has loaded or refused every tile; earlier tiles stay until `clear`.
 * `opacity` is 0–1, shared by every tile.
 * Not the per-coadd `MosaicLayer` in @types/mosaic, which shares its name.
 */
export type MosaicLayer = {
    show(tiles: MosaicTile[], opacity: number): Promise<void>;
    setOpacity(opacity: number): void;
    clear(): void;
};
