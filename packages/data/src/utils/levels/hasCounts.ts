import type { Histogram } from '../../@types/levels/Histogram';

/** False for a coadd with no finite pixel at the histogram's level: `histogramPercentile` throws on it. */
export function hasCounts(h: Histogram): boolean {
    return h.counts.some((c) => c > 0);
}
