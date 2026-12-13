import type { LevelImage } from '../../@types/levels/LevelImage';
import { finiteBlockMean } from './finiteBlockMean';
import { EDGE_SIDES } from './levels.constants';

/**
 * The four `overlapPx`-wide border strips of a square `full`, each binned `bin`×, stacked as row blocks in
 * `EDGE_SIDES` order. x strips are transposed (strip column -> output row, strip row -> output column) so
 * every block is `full.width / bin` wide. Plain loops: `full` is 100 M floats.
 */
export function cutEdges(full: LevelImage, overlapPx: number, bin: number): LevelImage {
    const { width, height, data } = full;
    if (width !== height) throw new Error(`cutEdges needs a square image, got ${width}x${height}`);
    const outW = width / bin;
    const block = overlapPx / bin;
    const out = new Float32Array(outW * block * EDGE_SIDES.length);
    EDGE_SIDES.forEach((side, k) => {
        const isX = side === 'xLow' || side === 'xHigh';
        const start = side === 'xLow' || side === 'yLow' ? 0 : width - overlapPx;
        for (let i = 0; i < block; i++) {
            const rowOut = (k * block + i) * outW;
            for (let j = 0; j < outW; j++) {
                const [r0, c0] = isX ? [j * bin, start + i * bin] : [start + i * bin, j * bin];
                out[rowOut + j] = finiteBlockMean(data, width, r0, c0, bin);
            }
        }
    });
    return { width: outW, height: block * EDGE_SIDES.length, data: out };
}
