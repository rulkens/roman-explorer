import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { NormaliseStep } from '@roman-explorer/shared/@types/recipe/steps/NormaliseStep';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import type { MeasuredRange } from '../../@types/recipe/MeasuredRange';

/**
 * Each measured filter's sky and spread (MJy/sr) from its pooled histogram; a filter without one is absent. The
 * spread runs from the `low` percentile to the `high` one. The sky is the `low` percentile, or under 'neutral' sits
 * below each median by one shared share t of its spread, so every filter's median normalises to t and the sky draws
 * grey. Overrides are not here: they apply after, in `mosaicDisplay`.
 */
export function measuredRanges(
    normalise: Omit<NormaliseStep, 'kind' | 'perFilter'>,
    filters: FilterId[],
    stats: Record<FilterId, Histogram>,
): Record<FilterId, MeasuredRange> {
    const rows = filters.flatMap((filter) => {
        const histogram = stats[filter];
        if (!histogram) return [];
        const low = histogramPercentile(histogram, normalise.low);
        const spread = histogramPercentile(histogram, normalise.high) - low;
        return [{ filter, low, spread, median: histogramPercentile(histogram, 50) }];
    });
    // A flat filter (spread ≤ 0) has no share to give: it keeps its low sky, else t is NaN for every filter.
    const neutral = normalise.skyFrom === 'neutral';
    const shared = rows.filter((r) => r.spread > 0);
    const t = shared.reduce((sum, r) => sum + (r.median - r.low) / r.spread, 0) / shared.length;
    return Object.fromEntries(
        rows.map(({ filter, low, spread, median }) => [
            filter,
            { sky: neutral && spread > 0 ? median - t * spread : low, spread },
        ]),
    );
}
