import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { MixLayer } from '../../@types/color/MixLayer';
import type { MosaicDisplay } from '../../@types/mosaic/MosaicDisplay';
import type { LayerParams } from '../../@types/overlay/LayerParams';
import { balanceWeights } from '../color/balanceWeights';
import { layerColours } from '../color/layerColours';
import { UNMEASURED_SKY, UNMEASURED_SPREAD } from './recipe.constants';
import { stepOf } from './stepOf';

/**
 * The one row the overlay draws from: the recipe's steps over the area's effective `mix`, with each
 * filter's sky and spread from its pooled percentiles unless the recipe overrides them.
 */
export function mosaicDisplay(
    recipe: Recipe,
    mix: MixLayer[],
    stats: Record<FilterId, Histogram>,
    offsets: Record<string, number>,
): MosaicDisplay {
    const normalise = stepOf(recipe, 'normalise');
    const colour = stepOf(recipe, 'colour');
    const { curve, black, white, softness } = stepOf(recipe, 'stretch');
    const { gain, opacity } = stepOf(recipe, 'display');
    const weights = balanceWeights(layerColours(colour, mix));

    const layers = mix.flatMap(({ filter }): LayerParams[] => {
        if (!weights[filter]) return [];
        const set = normalise.perFilter[filter] ?? {};
        const histogram = stats[filter];
        const low = histogram ? histogramPercentile(histogram, normalise.low) : UNMEASURED_SKY;
        const high = histogram
            ? histogramPercentile(histogram, normalise.high)
            : low + UNMEASURED_SPREAD;
        return [
            {
                filter,
                weight: weights[filter],
                sky: set.sky ?? low,
                spread: set.spread ?? high - low,
                gain: set.gain ?? 1,
                measured: histogram !== undefined,
            },
        ];
    });

    return {
        layers,
        stretch: { curve, black, white, softness },
        combine: stepOf(recipe, 'combine').mode,
        colormap: colour.mode === 'colormap' ? colour.map : null,
        offsets: recipe.steps.some((step) => step.kind === 'background') ? offsets : {},
        gain,
        opacity,
    };
}
