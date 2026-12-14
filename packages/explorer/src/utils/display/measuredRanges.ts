import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { NormaliseStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/NormaliseStep';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import type { MeasuredRange } from '../../@types/processingRecipe/MeasuredRange';

/**
 * Each measured filter's sky and spread (MJy/sr) from its pooled histogram; a filter without one is absent. The sky
 * is the `low` percentile and the spread runs from it to the `high` one. Overrides are not here: they apply after,
 * in `mosaicDisplay`.
 */
export function measuredRanges(
    normalise: Pick<NormaliseStep, 'low' | 'high'>,
    filters: FilterId[],
    stats: Record<FilterId, Histogram>,
): Record<FilterId, MeasuredRange> {
    return Object.fromEntries(
        filters.flatMap((filter) => {
            const histogram = stats[filter];
            if (!histogram) return [];
            const sky = histogramPercentile(histogram, normalise.low);
            return [
                [filter, { sky, spread: histogramPercentile(histogram, normalise.high) - sky }],
            ];
        }),
    );
}
