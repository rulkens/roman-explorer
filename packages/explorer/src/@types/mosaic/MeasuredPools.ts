import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * What the current area's coadds measure, pooled per filter (poolStats).
 * `stats` is each filter's merged level-2 histogram; a filter whose coadds all have empty ones is absent.
 * `sigmas` is its σ pool (poolSigma): per level, the finite σ cells of every coadd, MJy/sr.
 */
export type MeasuredPools = {
    stats: Record<FilterId, Histogram>;
    sigmas: Record<FilterId, number[][]>;
};
