import type { LevelImage } from '../../@types/levels/LevelImage';
import { squaredDistances } from '../geometry/squaredDistances';
import { gapPixels } from './gapPixels';

/**
 * In place: `weight` becomes 0 where `image` is NaN, and is multiplied by smoothstep(d / marginPx),
 * smoothstep(t) = t²(3 − 2t), at a pixel within `marginPx` (Euclidean) of its nearest gap pixel.
 * A gap pixel is NaN in a 4-connected NaN component of more than `speckMaxPx` pixels, edge-joined or not.
 * So a visit fades out towards its own gaps and the visits that cover them take over across the band.
 */
export function featherWeights(
    image: LevelImage,
    weight: Float32Array,
    marginPx: number,
    speckMaxPx: number,
): void {
    const { width, height, data } = image;
    for (let p = 0; p < data.length; p++) if (data[p] !== data[p]) weight[p] = 0;
    const gap = gapPixels(image, speckMaxPx);
    if (!gap.includes(1)) return;
    const d2 = squaredDistances(gap, width, height);
    const margin2 = marginPx * marginPx;
    for (let p = 0; p < d2.length; p++) {
        if (d2[p] >= margin2) continue;
        const t = Math.sqrt(d2[p]) / marginPx;
        weight[p] *= t * t * (3 - 2 * t);
    }
}
