import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { NormaliseStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/NormaliseStep';
import type { AnchorLayer } from '../../@types/mosaic/display/AnchorLayer';
import type { LayerParams } from '../../@types/overlay/LayerParams';
import { ANCHOR_SKY_PERCENT } from './display.constants';
import { measuredRanges } from './measuredRanges';
import { mixMeasured } from './mixMeasured';

/**
 * Each layer's balance anchors: sky the pooled p50, normalised over its measured range; null until every layer is
 * measured (`mixMeasured`). A layer's sky, spread and gain are left out, so a person's overrides and gains stay
 * visible over the balance (owner ruling 1).
 */
export function anchorLayers(
    layers: LayerParams[],
    stats: Record<FilterId, Histogram>,
    normalise: Pick<NormaliseStep, 'low' | 'high'>,
): AnchorLayer[] | null {
    const filters = layers.map((layer) => layer.filter);
    if (!mixMeasured(filters, stats)) return null;
    const ranges = measuredRanges(normalise, filters, stats);
    return layers.map(({ filter, group, luminance, sigmas }) => ({
        group,
        luminance,
        p50: histogramPercentile(stats[filter], ANCHOR_SKY_PERCENT),
        low: ranges[filter].sky,
        spread: ranges[filter].spread,
        sigma: sigmas[0] ?? NaN,
    }));
}
