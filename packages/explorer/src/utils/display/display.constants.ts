import type { ChromaStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/ChromaStep';
import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';
import type { SaturationStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/SaturationStep';
import type { ToneStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/ToneStep';
import { IDENTITY_CURVE } from '../../processingRecipes/steps/finish/toneStep.constants';

/**
 * Placeholders for a filter with no pooled stats yet. Its layer is not `measured`, so it draws nothing (`planDraws`):
 * these values never reach the GPU, and tuning them changes nothing.
 */
export const UNMEASURED_SKY = 0;
export const UNMEASURED_SPREAD = 1;
/** The gain of a filter without a per-filter override. */
export const UNSET_GAIN = 1;
/**
 * Per-filter gain floor: accumulate divides by it to find a saturated pixel's raw value, so 0 would draw a hole, and the
 * luminance weights divide by it, so 0 would make them NaN.
 */
export const MIN_FILTER_GAIN = 1e-3;

/**
 * What an absent tone or saturation step draws: the identity, written here rather than read from the registry
 * defaults (what a step starts at when switched on), so the two can change independently.
 */
export const TONE_IDENTITY: ToneStep = { kind: 'tone', contrast: 1, curve: IDENTITY_CURVE };
export const SATURATION_IDENTITY: SaturationStep = {
    kind: 'saturation',
    saturation: 1,
    vibrance: 0,
};

/** What an absent local contrast step draws: compress 0 and detail 1 leave every pixel as it is (radius and knee
 * then change nothing). */
export const LOCAL_CONTRAST_IDENTITY: LocalContrastStep = {
    kind: 'localContrast',
    radius: 20,
    compress: 0,
    knee: 0.25,
    detail: 1,
};
/** What an absent colour noise step draws: radius 0 (chromaFrame's σ 0 skips the passes) and no fade. */
export const CHROMA_IDENTITY: Omit<ChromaStep, 'kind'> = { radius: 0, fade: 0 };
/** Display luma floor before log2: below 8-bit sRGB's first step (3e-4 linear), so every shown level keeps its log. */
export const LOCAL_CONTRAST_FLOOR = 1e-4;
/** Balance's sky anchor is each filter's pooled median, whatever `normalise.low` sets the sky's level to. */
export const ANCHOR_SKY_PERCENT = 50;
/** A channel whose white and sky anchors differ by less (display-linear) has no signal to balance and stays as it is.
 * Under Lupton with black ≠ 0 such a channel carries black's lift, which differs between
 * the anchors, so it is balanced like the others: that lift is a grey the pixel does show. */
export const BALANCE_MIN_SPAN = 1e-4;
