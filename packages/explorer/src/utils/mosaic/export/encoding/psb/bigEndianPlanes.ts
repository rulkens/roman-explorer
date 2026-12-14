import { PSB_SAMPLE_BYTES } from './psb.constants';
import type { PixelBlock } from '../../../../../@types/mosaic/export/encoding/PixelBlock';

/** One big-endian plane per channel of `block`, de-interleaved: what a PSB's channel data holds. */
export function bigEndianPlanes({ width, height, channels, data }: PixelBlock): Uint8Array[] {
    const pixels = width * height;
    return Array.from({ length: channels }, (_, c) => {
        const plane = new Uint8Array(pixels * PSB_SAMPLE_BYTES);
        const view = new DataView(plane.buffer);
        for (let i = 0; i < pixels; i++)
            view.setUint16(i * PSB_SAMPLE_BYTES, data[i * channels + c]);
        return plane;
    });
}
