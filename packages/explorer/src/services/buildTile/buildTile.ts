import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { PlannedTile } from '../../@types/mosaic/PlannedTile';
import type { MosaicTile } from '../../@types/mosaic/MosaicTile';
import type { RgbaImage } from '../../@types/mosaic/RgbaImage';
import { composeLayers } from '../../utils/mosaic/composeLayers';
import { MOSAIC_TILE_PX } from '../../utils/mosaic/mosaic.constants';
import { skycellWcs } from '../../utils/mosaic/skycellWcs';
import { fetchPreview } from '../previewCache/previewCache';
import { previewUrl } from './utils/previewUrl';

const canvas = () => new OffscreenCanvas(MOSAIC_TILE_PX, MOSAIC_TILE_PX);

async function decode(coadd: CoaddRef, signal: AbortSignal): Promise<RgbaImage> {
    const bitmap = await createImageBitmap(await fetchPreview(previewUrl(coadd), signal), {
        resizeWidth: MOSAIC_TILE_PX,
        resizeHeight: MOSAIC_TILE_PX,
    });
    const context = canvas().getContext('2d', { willReadFrequently: true })!;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return context.getImageData(0, 0, MOSAIC_TILE_PX, MOSAIC_TILE_PX);
}

/** Fetches, decodes and mixes one skycell's previews into a placed colour PNG; rejects if any preview fails. */
export async function buildTile(tile: PlannedTile, signal: AbortSignal): Promise<MosaicTile> {
    const layers = await Promise.all(
        tile.layers.map(async ({ coadd, color }) => ({
            image: await decode(coadd, signal),
            color,
        })),
    );
    const { data } = composeLayers(layers);
    const out = canvas();
    out.getContext('2d')!.putImageData(
        new ImageData(data as Uint8ClampedArray<ArrayBuffer>, MOSAIC_TILE_PX, MOSAIC_TILE_PX),
        0,
        0,
    );
    return {
        name: tile.name,
        wcs: skycellWcs(tile.corners, MOSAIC_TILE_PX),
        image: await out.convertToBlob({ type: 'image/png' }),
    };
}
