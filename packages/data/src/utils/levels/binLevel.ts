import type { LevelImage } from '../../@types/levels/LevelImage';
import { finiteBlockMean } from './finiteBlockMean';

/** Next pyramid level: each 2×2 block to its finite mean (NaN only for an all-NaN block); throws on an odd side. */
export function binLevel({ width, height, data }: LevelImage): LevelImage {
    if (width % 2 || height % 2) throw new Error(`cannot halve ${width}x${height}`);
    const outW = width / 2;
    const outH = height / 2;
    const out = new Float32Array(outW * outH);
    for (let y = 0; y < outH; y++) {
        for (let x = 0; x < outW; x++)
            out[y * outW + x] = finiteBlockMean(data, width, y * 2, x * 2, 2);
    }
    return { width: outW, height: outH, data: out };
}
