import type { LevelImage } from '../../@types/levels/LevelImage';
import { robustSky } from './robustSky';

/**
 * `robustSky` σ of each of `cells × cells` equal cells, row-major from array row 0. A cell's
 * finite pixels are read on a fixed stride so at most `sampleMax` reach the estimator.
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
    const finite = new Float32Array(cellW * cellH);
    const grid: (number | null)[] = [];
    for (let r = 0; r < cells; r++) {
        for (let c = 0; c < cells; c++) {
            let count = 0;
            for (let y = r * cellH; y < (r + 1) * cellH; y++) {
                for (let x = c * cellW; x < (c + 1) * cellW; x++) {
                    const v = data[y * width + x];
                    if (Number.isFinite(v)) finite[count++] = v;
                }
            }
            const stride = Math.max(1, Math.ceil(count / sampleMax));
            const sample = new Float32Array(Math.ceil(count / stride));
            for (let s = 0; s < sample.length; s++) sample[s] = finite[s * stride];
            grid.push(robustSky(sample, minCount)?.sigma ?? null);
        }
    }
    return grid;
}
