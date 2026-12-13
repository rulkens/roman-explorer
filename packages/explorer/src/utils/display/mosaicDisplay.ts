import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { MixLayer } from '../../@types/color/MixLayer';
import type { MosaicDisplay } from '../../@types/mosaic/MosaicDisplay';
import type { LayerParams } from '../../@types/overlay/LayerParams';
import { balanceWeights } from '../color/balanceWeights';
import { layerColours } from '../color/layerColours';
import { measuredRange } from './measuredRange';
import { UNMEASURED_SKY, UNMEASURED_SPREAD } from './display.constants';
import { sigmaMedians } from '../levels/sigmaMedians';
import { stepOf } from '../recipe/stepOf';

/**
 * The one row the overlay draws from: the recipe's steps over the area's effective `mix`, with each
 * filter's sky and spread from its pooled percentiles unless the recipe overrides them, and its pooled σ.
 */
export function mosaicDisplay(
    recipe: Recipe,
    mix: MixLayer[],
    stats: Record<FilterId, Histogram>,
    offsets: Record<string, number>,
    sigmas: Record<FilterId, number[][]>,
): MosaicDisplay {
    const normalise = stepOf(recipe, 'normalise');
    const colour = stepOf(recipe, 'colour');
    const { kind: _kind, ...stretch } = stepOf(recipe, 'stretch');
    const { gain, opacity } = stepOf(recipe, 'display');
    const weights = balanceWeights(layerColours(colour, mix));

    const layers = mix.flatMap(({ filter }): LayerParams[] => {
        if (!weights[filter]) return [];
        const set = normalise.perFilter[filter] ?? {};
        const histogram = stats[filter];
        const measured = histogram && measuredRange(histogram, normalise.low, normalise.high);
        return [
            {
                filter,
                weight: weights[filter],
                sky: set.sky ?? measured?.sky ?? UNMEASURED_SKY,
                spread: set.spread ?? measured?.spread ?? UNMEASURED_SPREAD,
                gain: set.gain ?? 1,
                measured: histogram !== undefined,
                sigmas: sigmaMedians(sigmas[filter] ?? []),
            },
        ];
    });

    return {
        layers,
        stretch,
        combine: stepOf(recipe, 'combine').mode,
        colormap: colour.mode === 'colormap' ? colour.map : null,
        offsets: recipe.steps.some((step) => step.kind === 'background') ? offsets : {},
        fade: recipe.steps.find((step) => step.kind === 'fade')?.k ?? null,
        gain,
        opacity,
    };
}
