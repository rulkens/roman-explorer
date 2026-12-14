import type { LevelImage } from '../../@types/levels/LevelImage';
import { gapPixels } from './gapPixels';

/**
 * Squared distance along one line from each sample to the nearest low point of `f` (Felzenszwalb and
 * Huttenlocher's lower envelope of parabolas), into `out`; `v` and `z` are scratch of n and n + 1.
 */
function envelope(f: Float64Array, n: number, out: Float64Array, v: Int32Array, z: Float64Array) {
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < n; q++) {
        let s: number;
        while (((s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]))), s <= z[k])) k--;
        v[++k] = q;
        z[k] = s;
        z[k + 1] = Infinity;
    }
    for (let q = 0, j = 0; q < n; q++) {
        while (z[j + 1] < q) j++;
        out[q] = (q - v[j]) * (q - v[j]) + f[v[j]];
    }
}

/** px²: each pixel's squared Euclidean distance to the nearest set pixel of `seed`, rows then columns. */
function squaredDistances(seed: Uint8Array, width: number, height: number): Float32Array {
    const far = width * width + height * height;
    const longest = Math.max(width, height);
    const [f, out, z] = [
        new Float64Array(longest),
        new Float64Array(longest),
        new Float64Array(longest + 1),
    ];
    const v = new Int32Array(longest);
    const d2 = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
        const row = y * width;
        for (let x = 0; x < width; x++) f[x] = seed[row + x] ? 0 : far;
        envelope(f, width, out, v, z);
        for (let x = 0; x < width; x++) d2[row + x] = out[x];
    }
    for (let x = 0; x < width; x++) {
        for (let y = 0; y < height; y++) f[y] = d2[y * width + x];
        envelope(f, height, out, v, z);
        for (let y = 0; y < height; y++) d2[y * width + x] = out[y];
    }
    return d2;
}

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
