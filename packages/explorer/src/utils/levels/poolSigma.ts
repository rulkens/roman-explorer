import type { SigmaGrid } from '@roman-explorer/data/@types/levels/SigmaGrid';

/** A filter's σ pool (MJy/sr) after one more coadd: per level, the finite cells of every coadd pooled so far. */
export function poolSigma(pooled: number[][], grid: SigmaGrid): number[][] {
    const levels = Math.max(pooled.length, grid.levels.length);
    return Array.from({ length: levels }, (_, level) => [
        ...(pooled[level] ?? []),
        ...(grid.levels[level] ?? []).filter((v): v is number => v !== null),
    ]);
}
