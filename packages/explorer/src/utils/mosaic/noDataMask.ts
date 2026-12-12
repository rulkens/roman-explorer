import type { RgbaImage } from '../../@types/mosaic/RgbaImage';
import { NODATA_BYTE } from './mosaic.constants';

const isWhite = (data: Uint8ClampedArray, p: number) =>
    data[p * 4] === NODATA_BYTE &&
    data[p * 4 + 1] === NODATA_BYTE &&
    data[p * 4 + 2] === NODATA_BYTE;

/**
 * 1 where a preview has no data: flat white joined to the image edge. Saturated sources are the
 * same white, but data surrounds them; MAST's no-data area is the outside of the observed footprint.
 */
export function noDataMask({ width, height, data }: RgbaImage): Uint8Array {
    const mask = new Uint8Array(width * height);
    const stack: number[] = [];
    const visit = (p: number) => {
        if (mask[p] || !isWhite(data, p)) return;
        mask[p] = 1;
        stack.push(p);
    };
    for (let x = 0; x < width; x++) {
        visit(x);
        visit((height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
        visit(y * width);
        visit(y * width + width - 1);
    }
    for (let p = stack.pop(); p !== undefined; p = stack.pop()) {
        const x = p % width;
        if (x > 0) visit(p - 1);
        if (x < width - 1) visit(p + 1);
        if (p >= width) visit(p - width);
        if (p < (height - 1) * width) visit(p + width);
    }
    return mask;
}
