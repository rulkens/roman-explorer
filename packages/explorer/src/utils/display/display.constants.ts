import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/LocalContrastStep';
import type { SaturationStep } from '@roman-explorer/shared/@types/processingRecipe/steps/SaturationStep';
import type { ToneStep } from '@roman-explorer/shared/@types/processingRecipe/steps/ToneStep';
import { IDENTITY_CURVE } from '../../processingRecipes/steps/toneStep.constants';

/**
 * Placeholders for a filter with no pooled stats yet. Its layer is not `measured`, so its floats wait and its
 * preview levels itself (`previewLevels`): these values never reach the GPU, and tuning them changes nothing.
 */
export const UNMEASURED_SKY = 0;
export const UNMEASURED_SPREAD = 1;
/** The gain of a filter without a per-filter override. */
export const UNSET_GAIN = 1;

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
/** The base view's pixel is at most σ / LOCAL_CONTRAST_TAPS, so the Gaussian spans enough taps to stay smooth... */
export const LOCAL_CONTRAST_TAPS = 4;
/** ...and at least LOCAL_CONTRAST_MIN_PX screen pixels, so the base never costs more than a quarter of the screen. */
export const LOCAL_CONTRAST_MIN_PX = 2;
/** The base view extends this many σ past every screen edge, and the blur reaches as far: an edge pixel's base is
 * real sky, never a clamp. */
export const LOCAL_CONTRAST_PAD_SIGMAS = 3;
/** The base view's size rounds up to a multiple of this many base pixels, so its targets are rebuilt once every few
 * dozen zoom frames rather than on each one; the pad grows by at most half of it per side. */
export const LOCAL_CONTRAST_SIZE_STEP = 64;
/** Display luma floor before log2: below 8-bit sRGB's first step (3e-4 linear), so every shown level keeps its log. */
export const LOCAL_CONTRAST_FLOOR = 1e-4;
export const ARCSEC_PER_DEG = 3600;
/** Balance's sky anchor is each filter's pooled median, whatever `normalise.low` sets the sky's level to. */
export const ANCHOR_SKY_PERCENT = 50;
/** A channel whose white and sky anchors differ by less (display-linear) has no signal to balance and stays as it is:
 * green in a blue + red mix. Under Lupton with black ≠ 0 such a channel carries black's lift, which differs between
 * the anchors, so it is balanced like the others: that lift is a grey the pixel does show. */
export const BALANCE_MIN_SPAN = 1e-4;
