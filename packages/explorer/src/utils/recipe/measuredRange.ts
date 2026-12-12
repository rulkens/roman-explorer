import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import type { MeasuredRange } from '../../@types/recipe/MeasuredRange';

/** Sky at the `low` percentile, spread up to the `high` one (both 0–100), from a filter's pooled histogram. */
export function measuredRange(histogram: Histogram, low: number, high: number): MeasuredRange {
    const sky = histogramPercentile(histogram, low);
    return { sky, spread: histogramPercentile(histogram, high) - sky };
}
