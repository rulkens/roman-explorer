import type { LevelImage } from '../../@types/levels/LevelImage';
import { robustSigma } from './robustSigma';

/**
 * `robustSigma` of each of `cells × cells` equal cells, row-major from array row 0. Each cell is
 * read on a fixed stride so at most `sampleMax` pixels reach the estimator.
 */
export function sigmaGrid(
    { width, height, data }: LevelImage,
    cells: number,
    sampleMax: number,
    minCount: number,
): (number | null)[] {
    if (width % cells || height % cells)
        throw new Error(`${width}x${height} does not split into ${cells}x${cells} whole cells`);
    const cellW = width / cells;
    const cellH = height / cells;
    const stride = Math.ceil((cellW * cellH) / sampleMax);
    const sample = new Float32Array(Math.ceil((cellW * cellH) / stride));
    const grid: (number | null)[] = [];
    for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
            for (let i = 0, s = 0; i < cellW * cellH; i += stride, s++) {
                const y = r * cellH + Math.floor(i / cellW);
                sample[s] = data[y * width + c * cellW + (i % cellW)];
            }
            grid.push(robustSigma(sample, minCount));
        }
    }
    return grid;
}
