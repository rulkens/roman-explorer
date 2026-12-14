import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { MosaicDisplay } from '../../@types/mosaic/display/MosaicDisplay';
import type { LayerParams } from '../../@types/overlay/LayerParams';
import { balanceWeights } from '../color/balanceWeights';
import { anchorLayers } from './anchorLayers';
import { layerColours } from '../color/layerColours';
import { CURVE_KNOTS } from '../../processingRecipes/steps/finish/toneStep.constants';
import { layerGroups } from './layerGroups';
import { localContrastOf } from './localContrastOf';
import { measuredRanges } from './measuredRanges';
import { monotoneTangents } from './monotoneTangents';
import {
    SATURATION_IDENTITY,
    TONE_IDENTITY,
    UNMEASURED_SKY,
    UNSET_GAIN,
    UNMEASURED_SPREAD,
} from './display.constants';
import { sigmaMedians } from '../levels/sigmaMedians';
import { drawnRecipe } from '../processingRecipe/drawnRecipe';
import { luminanceFilter } from '../processingRecipe/luminanceFilter';
import { enabledStep } from '../processingRecipe/steps/enabledStep';
import { stepOf } from '../processingRecipe/steps/stepOf';

/**
 * The one row the overlay draws from: the processing recipe's steps as the area draws them (drawnRecipe) over its effective `mix`, with each
 * filter's sky and spread from its pooled percentiles unless the processing recipe overrides them, and its pooled σ. Weights
 * are balanced over colour groups, not filters: filters of one colour stretch as one, their gains scaling the mean.
 * The luminance step's filter is a layer of its own, though it takes no colour; its amount is 0 while it draws off.
 * A tone, saturation or local contrast step that is off draws the identity (display.constants); balance waits until
 * every mixed filter is measured (`anchorLayers`).
 */
export function mosaicDisplay(
    stored: ProcessingRecipe,
    mix: MixLayer[],
    stats: Record<FilterId, Histogram>,
    offsets: Record<string, number>,
    sigmas: Record<FilterId, number[][]>,
): MosaicDisplay {
    const processingRecipe = drawnRecipe(stored, mix);
    const { low, high, perFilter } = stepOf(processingRecipe, 'normalise');
    const colour = stepOf(processingRecipe, 'colour');
    const { kind: _kind, enabled: _enabled, ...stretch } = stepOf(processingRecipe, 'stretch');
    const { gain, opacity } = stepOf(processingRecipe, 'display');
    const { contrast, curve } = enabledStep(processingRecipe, 'tone') ?? TONE_IDENTITY;
    const { saturation, vibrance } =
        enabledStep(processingRecipe, 'saturation') ?? SATURATION_IDENTITY;
    const { kind: _contrastKind, ...localContrast } = localContrastOf(processingRecipe);
    const luminance = luminanceFilter(processingRecipe);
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
                gain: set.gain ?? UNSET_GAIN,
                measured: measured !== undefined,
                sigmas: sigmaMedians(sigmas[filter] ?? []),
            },
        ];
    });

    const balanced = enabledStep(processingRecipe, 'balance') !== undefined;

    return {
        layers,
        groupWeights: balanceWeights(groups.colours),
        stretch,
        combine: stepOf(processingRecipe, 'combine').mode,
        colormap: colour.mode === 'colormap' ? colour.map : null,
        offsets: enabledStep(processingRecipe, 'background') ? offsets : {},
        fade: enabledStep(processingRecipe, 'fade')?.k ?? null,
        gain,
        opacity,
        luminance: luminance ? stepOf(processingRecipe, 'luminance').amount : 0,
        tone: { contrast, curve, tangents: monotoneTangents(curve, 1 / (CURVE_KNOTS - 1)) },
        saturation: { saturation, vibrance },
        localContrast,
        balance: balanced ? anchorLayers(layers, stats, { low, high }) : null,
    };
}
