import type { RgbaImage } from '../../@types/mosaic/RgbaImage';
import { NODATA_BYTE } from './mosaic.constants';

/**
 * Stacks three single-filter previews into one colour image. A preview is a stretched
 * grey, so its red byte is its value; a missing channel stays 0. A pixel that is flat white
 * is no data: it adds nothing, so where every preview has none the result is transparent.
 * Alpha is the most opaque of the previews that have data. All supplied images must share one size.
 */
export function composeChannels(
    r: RgbaImage | null,
    g: RgbaImage | null,
    b: RgbaImage | null,
): RgbaImage {
    const ref = r ?? g ?? b;
    if (!ref) return { width: 0, height: 0, data: new Uint8ClampedArray(0) };
    const data = new Uint8ClampedArray(ref.data.length);
    [r, g, b].forEach((src, channel) => {
        if (!src) return;
        const px = src.data;
        for (let i = 0; i < data.length; i += 4) {
            const noData =
                px[i] === NODATA_BYTE && px[i + 1] === NODATA_BYTE && px[i + 2] === NODATA_BYTE;
            if (noData || px[i + 3] === 0) continue;
            data[i + channel] = px[i];
            data[i + 3] = Math.max(data[i + 3], px[i + 3]);
        }
    });
    return { width: ref.width, height: ref.height, data };
}
