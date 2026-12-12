import type { RgbaImage } from '../../@types/mosaic/RgbaImage';

/**
 * Stacks three single-filter previews into one colour image. A preview is a stretched
 * grey, so its red byte is its value; a missing channel stays 0. Alpha is the most opaque
 * of the inputs. All supplied images must share one size.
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
        for (let i = 0; i < data.length; i += 4) {
            data[i + channel] = src.data[i];
            data[i + 3] = Math.max(data[i + 3], src.data[i + 3]);
        }
    });
    return { width: ref.width, height: ref.height, data };
}
