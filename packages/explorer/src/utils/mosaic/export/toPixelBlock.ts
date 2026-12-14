import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { PixelBlock } from '../../../@types/mosaic/export/encoding/PixelBlock';

/**
 * A read-back rgba float tile quantised to 16 bits: `round(clamp(v, 0, 1) × 65535)`, NaN 0. Three channels keep
 * rgb, interleaved; one keeps r (a filter's solo renders grey, so r carries it).
 */
export function toPixelBlock(
    rgba: Float32Array,
    [width, height]: Vec2,
    channels: 1 | 3,
): PixelBlock {
    const data = new Uint16Array(width * height * channels);
    for (let i = 0; i < width * height; i++)
        for (let c = 0; c < channels; c++) {
            const v = rgba[4 * i + c];
            // `v > 0` is false for NaN too.
            data[i * channels + c] = v > 0 ? Math.round(Math.min(v, 1) * 65535) : 0;
        }
    return { width, height, channels, data };
}
