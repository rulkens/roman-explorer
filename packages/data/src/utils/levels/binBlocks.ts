import type { LevelImage } from '../../@types/levels/LevelImage';
import { finiteBlockMean } from './finiteBlockMean';

/** Bins `factor`×`factor` blocks to their finite mean (NaN only for an all-NaN block); sides must divide. */
export function binBlocks(image: LevelImage, factor: number): LevelImage {
    const { width, height, data } = image;
    if (width % factor || height % factor) throw new Error(`cannot bin ${width}x${height} by ${factor}`);
    const outW = width / factor;
    const outH = height / factor;
    const out = new Float32Array(outW * outH);
    for (let y = 0; y < outH; y++) {
        for (let x = 0; x < outW; x++) out[y * outW + x] = finiteBlockMean(data, width, y * factor, x * factor, factor);
    }
    return { width: outW, height: outH, data: out };
}
