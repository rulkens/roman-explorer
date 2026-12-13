import type { SaturationStep } from '@roman-explorer/shared/@types/recipe/steps/SaturationStep';
import type { ToneStep } from '@roman-explorer/shared/@types/recipe/steps/ToneStep';
import { IDENTITY_CURVE } from '../../recipes/steps/toneStep.constants';

/**
 * Placeholders for a filter with no pooled stats yet. Its layer is not `measured`, so its floats wait and its
 * preview levels itself (`previewLevels`): these values never reach the GPU, and tuning them changes nothing.
 */
export const UNMEASURED_SKY = 0;
export const UNMEASURED_SPREAD = 1;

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
