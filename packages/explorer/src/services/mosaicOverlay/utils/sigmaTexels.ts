import type { SigmaGrid } from '@roman-explorer/data/@types/levels/SigmaGrid';

/** One level of the σ grid as r32float texels; null becomes NaN (no data, skipped by `sampleFinite`), never 0, which the fade divides by. */
export function sigmaTexels(grid: SigmaGrid, level: number): Float32Array {
    return Float32Array.from(grid.levels[level], (sigma) => sigma ?? NaN);
}
