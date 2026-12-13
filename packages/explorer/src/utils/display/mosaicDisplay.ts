import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import type { MosaicDisplay } from '../../@types/mosaic/MosaicDisplay';
import type { LayerParams } from '../../@types/overlay/LayerParams';
import { balanceWeights } from '../color/balanceWeights';
import { anchorLayers } from './anchorLayers';
import { layerColours } from '../color/layerColours';
import { CURVE_KNOTS } from '../../recipes/steps/toneStep.constants';
import { layerGroups } from './layerGroups';
import { localContrastOf } from './localContrastOf';
import { measuredRanges } from './measuredRanges';
import { monotoneTangents } from './monotoneTangents';
import {
    SATURATION_IDENTITY,
    TONE_IDENTITY,
    UNMEASURED_SKY,
    UNMEASURED_SPREAD,
} from './display.constants';
import { sigmaMedians } from '../levels/sigmaMedians';
import { luminanceFilter } from '../recipe/luminanceFilter';
import { mixedLuminance } from '../recipe/mixedLuminance';
import { stepOf } from '../recipe/stepOf';

/**
 * The one row the overlay draws from: the recipe's steps over the area's effective `mix`, with each
 * filter's sky and spread from its pooled percentiles unless the recipe overrides them, and its pooled σ. Weights
 * are balanced over colour groups, not filters: filters of one colour stretch as one, their gains scaling the mean.
 * The luminance step's filter is a layer of its own, though it takes no colour; its amount is 0 unmixed.
 * An absent tone, saturation or local contrast step draws the identity (display.constants). Balance waits until
 * every mixed filter is measured: an unmeasured filter's group would be missing from the anchors and tint the rest.
 */
export function mosaicDisplay(
    recipe: Recipe,
    mix: MixLayer[],
    stats: Record<FilterId, Histogram>,
    offsets: Record<string, number>,
    sigmas: Record<FilterId, number[][]>,
): MosaicDisplay {
    const { low, high, perFilter } = stepOf(recipe, 'normalise');
    const colour = stepOf(recipe, 'colour');
    const { kind: _kind, ...stretch } = stepOf(recipe, 'stretch');
    const { gain, opacity } = stepOf(recipe, 'display');
    const { contrast, curve } = recipe.steps.find((s) => s.kind === 'tone') ?? TONE_IDENTITY;
    const { saturation, vibrance } =
        recipe.steps.find((s) => s.kind === 'saturation') ?? SATURATION_IDENTITY;
    const { kind: _contrastKind, ...localContrast } = localContrastOf(recipe);
    const luminance = mixedLuminance(luminanceFilter(recipe), mix);
    const groups = layerGroups(layerColours(colour, mix, luminance), mix, luminance);
    const ranges = measuredRanges(
        { low, high },
        mix.map((layer) => layer.filter),
        stats,
    );

    const layers = mix.flatMap(({ filter }): LayerParams[] => {
        const group = groups.groupOf[filter];
        const set = perFilter[filter] ?? {};
        const measured = ranges[filter];
        return [
            {
                filter,
                group,
                sky: set.sky ?? measured?.sky ?? UNMEASURED_SKY,
                spread: set.spread ?? measured?.spread ?? UNMEASURED_SPREAD,
                gain: set.gain ?? 1,
                measured: measured !== undefined,
                sigmas: sigmaMedians(sigmas[filter] ?? []),
            },
        ];
    });

    const balanced = recipe.steps.some((step) => step.kind === 'balance');
    const measured = layers.length > 0 && layers.every((layer) => layer.measured);

    return {
        layers,
        groupWeights: balanceWeights(groups.colours),
        stretch,
        combine: stepOf(recipe, 'combine').mode,
        colormap: colour.mode === 'colormap' ? colour.map : null,
        offsets: recipe.steps.some((step) => step.kind === 'background') ? offsets : {},
        fade: recipe.steps.find((step) => step.kind === 'fade')?.k ?? null,
        gain,
        opacity,
        luminance: luminance ? stepOf(recipe, 'luminance').amount : 0,
        tone: { contrast, curve, tangents: monotoneTangents(curve, 1 / (CURVE_KNOTS - 1)) },
        saturation: { saturation, vibrance },
        contrast: localContrast,
        balance: balanced && measured ? anchorLayers(layers, stats, { low, high }) : null,
    };
}
