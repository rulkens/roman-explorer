import type { MosaicPlan } from '../@types/mosaic/MosaicPlan';
import type { MosaicTile } from '../@types/mosaic/MosaicTile';
import type { RgbaImage } from '../@types/mosaic/RgbaImage';
import { composeChannels } from '../utils/mosaic/composeChannels';
import { MOSAIC_TILE_PX } from '../utils/mosaic/mosaic.constants';
import { skycellWcs } from '../utils/mosaic/skycellWcs';
import { fetchPreview } from './previewCache';

type PlannedTile = Extract<MosaicPlan, { status: 'ok' }>['tiles'][number];

const canvas = () => new OffscreenCanvas(MOSAIC_TILE_PX, MOSAIC_TILE_PX);

async function decode(url: string | null, signal: AbortSignal): Promise<RgbaImage | null> {
    if (!url) return null;
    const bitmap = await createImageBitmap(await fetchPreview(url, signal), {
        resizeWidth: MOSAIC_TILE_PX,
        resizeHeight: MOSAIC_TILE_PX,
    });
    const context = canvas().getContext('2d', { willReadFrequently: true })!;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return context.getImageData(0, 0, MOSAIC_TILE_PX, MOSAIC_TILE_PX);
}

/** Fetches, decodes and stacks one skycell's previews into a placed colour PNG; rejects if any preview fails. */
export async function buildTile(tile: PlannedTile, signal: AbortSignal): Promise<MosaicTile> {
    const [r, g, b] = await Promise.all(tile.urls.map((url) => decode(url, signal)));
    const { data } = composeChannels(r, g, b);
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
