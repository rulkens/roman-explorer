import type { MaskedImage } from '../../@types/source/MaskedImage';

/** Drops `border` pixels from every side of the values and the mask. */
export function cropCore(full: MaskedImage, border: number): MaskedImage {
    const width = full.width - 2 * border;
    const height = full.height - 2 * border;
    const data = new Float32Array(width * height);
    const mask = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
        const from = (y + border) * full.width + border;
        data.set(full.data.subarray(from, from + width), y * width);
        mask.set(full.mask.subarray(from, from + width), y * width);
    }
    return { width, height, data, mask };
}
