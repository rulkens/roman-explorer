import type { MosaicTile } from '../mosaic/MosaicTile';

export type MosaicLayer = {
    show(tiles: MosaicTile[], opacity: number): Promise<void>;
    setOpacity(opacity: number): void;
    clear(): void;
};
