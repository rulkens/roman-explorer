import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * Each filter's pools over the current plan's coadds: its merged level-2 histogram (a filter whose coadds all have
 * empty ones is absent) and its σ pool (poolSigma: per level, the finite σ cells of every coadd, MJy/sr).
 */
export type MeasuredPools = {
    stats: Record<FilterId, Histogram>;
    sigmas: Record<FilterId, number[][]>;
};
