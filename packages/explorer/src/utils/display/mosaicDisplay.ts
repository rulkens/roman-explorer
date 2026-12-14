import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { BackgroundPlane } from '../../@types/mosaic/BackgroundPlane';
import type { MosaicDisplay } from '../../@types/mosaic/display/MosaicDisplay';
import type { LayerParams } from '../../@types/overlay/LayerParams';
import { balanceWeights } from '../color/balanceWeights';
import { anchorLayers } from './anchorLayers';
import { applyLook } from './applyLook';
import { layerColours } from '../color/layerColours';
import { CURVE_KNOTS } from '../../processingRecipes/steps/finish/toneStep.constants';
import { layerGroups } from './layerGroups';
import { localContrastOf } from './localContrastOf';
import { luminanceWeights } from './luminanceWeights';
import { measuredRanges } from './measuredRanges';
import { monotoneTangents } from './monotoneTangents';
import {
    CHROMA_IDENTITY,
    SATURATION_IDENTITY,
    TONE_IDENTITY,
    UNMEASURED_SKY,
    UNSET_GAIN,
    UNMEASURED_SPREAD,
} from './display.constants';
import { sigmaMedians } from '../levels/sigmaMedians';
import { drawnRecipe } from '../processingRecipe/drawnRecipe';
import { enabledStep } from '../processingRecipe/steps/enabledStep';
import { stepOf } from '../processingRecipe/steps/stepOf';

/**
 * The one row the overlay draws from: the processing recipe's steps as the area draws them (drawnRecipe) over its
 * effective `mix`, with each filter's sky and spread from its pooled percentiles unless the processing recipe
 * overrides them, and its pooled σ. Weights are balanced over colour groups, not filters: filters of one colour
 * stretch as one, their gains scaling the mean. A group with no measured layer weighs 0 (planDraws skips unmeasured
 * layers), so the groups that draw sum to 1 and coverage reaches 1.
 * Every mixed filter takes its colour and a weight in the luminance target (luminanceWeights; amount 0 while the step
 * draws off).
 * A tone, saturation or local contrast step that is off draws the identity (display.constants); balance waits until
 * every mixed filter is measured (`anchorLayers`). The look's trims move the finished row last (applyLook).
 */
export function mosaicDisplay(
    stored: ProcessingRecipe,
    mix: MixLayer[],
    stats: Record<FilterId, Histogram>,
    offsets: Record<string, number>,
    sigmas: Record<FilterId, number[][]>,
    planes: Record<FilterId, BackgroundPlane>,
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
    const luminance = enabledStep(processingRecipe, 'luminance');
    const {
        kind: _chromaKind,
        enabled: _chromaOn,
        ...chroma
    } = enabledStep(processingRecipe, 'chroma') ?? {
        kind: 'chroma',
        enabled: false,
        ...CHROMA_IDENTITY,
    };
    const groups = layerGroups(layerColours(colour, mix), mix);
    const ranges = measuredRanges(
        { low, high },
        mix.map((layer) => layer.filter),
        stats,
    );

    // Luminance weights read each layer's σ, gain and spread, so they fill in once the layers exist.
    const unweighed = mix.flatMap(({ filter }): LayerParams[] => {
        const group = groups.groupOf[filter];
        const set = perFilter[filter] ?? {};
        const measured = ranges[filter];
        return [
            {
                filter,
                group,
                luminance: 0,
                sky: set.sky ?? measured?.sky ?? UNMEASURED_SKY,
                spread: set.spread ?? measured?.spread ?? UNMEASURED_SPREAD,
                gain: set.gain ?? UNSET_GAIN,
                measured: measured !== undefined,
                sigmas: sigmaMedians(sigmas[filter] ?? []),
            },
        ];
    });

    const weights = luminanceWeights(luminance, unweighed);
    const layers = unweighed.map((layer) => ({ ...layer, luminance: weights[layer.filter] }));
    const drawn = new Set(layers.filter((l) => l.measured).map((l) => l.group));
    const balanced = enabledStep(processingRecipe, 'balance') !== undefined;

    return applyLook(
        {
            layers,
            groupWeights: balanceWeights(
                groups.colours.map((c, g): Vec3 => (drawn.has(g) ? c : [0, 0, 0])),
            ),
            stretch,
            combine: stepOf(processingRecipe, 'combine').mode,
            colormap: colour.mode === 'colormap' ? colour.map : null,
            offsets: enabledStep(processingRecipe, 'background') ? offsets : {},
            planes: enabledStep(processingRecipe, 'gradient') ? planes : {},
            fade: enabledStep(processingRecipe, 'fade')?.k ?? null,
            gain,
            opacity,
            luminance: luminance?.amount ?? 0,
            tone: { contrast, curve, tangents: monotoneTangents(curve, 1 / (CURVE_KNOTS - 1)) },
            saturation: { saturation, vibrance },
            localContrast,
            chroma,
            balance: balanced ? anchorLayers(layers, stats, { low, high }) : null,
        },
        stepOf(processingRecipe, 'look'),
    );
}
