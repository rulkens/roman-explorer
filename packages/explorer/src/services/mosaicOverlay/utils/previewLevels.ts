import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { hasCounts } from '@roman-explorer/data/utils/levels/hasCounts';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import {
    PREVIEW_HIGH_PERCENT,
    PREVIEW_LOW_PERCENT,
    PREVIEW_SPREAD,
} from '../mosaicOverlay.constants';

/**
 * [sky, spread] in preview units, so preview value v lands on the float normalisation (`sky`, `spread` MJy/sr, the
 * tile offset folded into `sky`). A MAST preview stretches its own coadd linearly, v = (x - p2) / (p98 - p2), so
 * (v - sky') / spread' = (x - sky) / spread gives sky' = (sky - p2) / (p98 - p2), spread' = spread / (p98 - p2).
 * Without the coadd's histogram (or an empty or flat one), the preview's own sky (`GreyImage.sky`) and the measured
 * NGC 2862 spread stand in.
 */
export function previewLevels(
    sky: number,
    spread: number,
    histogram: Histogram | null,
    ownSky: number,
): Vec2 {
    if (!histogram || !hasCounts(histogram)) return [ownSky, PREVIEW_SPREAD];
    const low = histogramPercentile(histogram, PREVIEW_LOW_PERCENT);
    const range = histogramPercentile(histogram, PREVIEW_HIGH_PERCENT) - low;
    return range > 0 ? [(sky - low) / range, spread / range] : [ownSky, PREVIEW_SPREAD];
}
