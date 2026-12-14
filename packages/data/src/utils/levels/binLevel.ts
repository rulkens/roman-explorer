import type { MaskedImage } from '../../@types/source/MaskedImage';
import { finiteBlockMean } from './finiteBlockMean';

/**
 * Next pyramid level: each 2×2 block to its finite mean (`finiteBlockMean`) and the OR of its mask bits;
 * throws on an odd side.
 */
export function binLevel({ width, height, data, mask }: MaskedImage): MaskedImage {
    if (width % 2 || height % 2) throw new Error(`cannot halve ${width}x${height}`);
    const outW = width / 2;
    const outH = height / 2;
    const out = new Float32Array(outW * outH);
    const outMask = new Uint8Array(outW * outH);
    for (let y = 0; y < outH; y++) {
        for (let x = 0; x < outW; x++) {
            const p = y * 2 * width + x * 2;
            out[y * outW + x] = finiteBlockMean(data, width, y * 2, x * 2, 2);
            outMask[y * outW + x] = mask[p] | mask[p + 1] | mask[p + width] | mask[p + width + 1];
        }
    }
    return { width: outW, height: outH, data: out, mask: outMask };
}
