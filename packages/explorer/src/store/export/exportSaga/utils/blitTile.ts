import type { PixelBlock } from '../../../../@types/mosaic/export/encoding/PixelBlock';

/** Copies `tile`'s rows into `band` (as wide as the frame, as many channels) with its left edge at column `x`. */
export function blitTile(band: PixelBlock, tile: PixelBlock, x: number): void {
    const row = tile.width * tile.channels;
    for (let r = 0; r < tile.height; r++)
        band.data.set(
            tile.data.subarray(r * row, (r + 1) * row),
            (r * band.width + x) * band.channels,
        );
}
