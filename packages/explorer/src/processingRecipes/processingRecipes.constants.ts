import { CORE_PX, CROP_PX } from '@roman-explorer/data/utils/levels/levels.constants';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { ExposureField } from '../@types/processingRecipe/editor/ExposureField';
import type { PrepRow } from '../@types/processingRecipe/editor/PrepRow';
import type { StepDef } from '../@types/processingRecipe/StepDef';
import { BACKGROUND_STEP } from './steps/backgroundStep.constants';
import { BALANCE_STEP } from './steps/balanceStep.constants';
import { COLOUR_STEP } from './steps/colourStep.constants';
import { COMBINE_STEP } from './steps/combineStep.constants';
import { DISPLAY_STEP } from './steps/displayStep.constants';
import { FADE_STEP } from './steps/fadeStep.constants';
import { LOCAL_CONTRAST_STEP } from './steps/localContrastStep.constants';
import { LUMINANCE_STEP } from './steps/luminanceStep.constants';
import { NORMALISE_STEP } from './steps/normaliseStep.constants';
import { SATURATION_STEP } from './steps/saturationStep.constants';
import { STRETCH_STEP } from './steps/stretchStep.constants';
import { TONE_STEP } from './steps/toneStep.constants';

/** One entry per step kind, keyed in step order: STEP_KINDS reads the key order. */
export const STEP_REGISTRY: { [K in StepKind]: StepDef<K> } = {
    background: BACKGROUND_STEP,
    normalise: NORMALISE_STEP,
    fade: FADE_STEP,
    stretch: STRETCH_STEP,
    colour: COLOUR_STEP,
    combine: COMBINE_STEP,
    luminance: LUMINANCE_STEP,
    balance: BALANCE_STEP,
    localContrast: LOCAL_CONTRAST_STEP,
    tone: TONE_STEP,
    saturation: SATURATION_STEP,
    display: DISPLAY_STEP,
};

/** Kinds in step order, the order a processing recipe's steps always come out in. */
export const STEP_KINDS = Object.keys(STEP_REGISTRY) as StepKind[];

/** Fixed prep, shown read-only above the steps; not part of a processing recipe. */
export const PREP_ROWS: PrepRow[] = [
    { label: 'Source', summary: 'science array' },
    { label: 'Verify', summary: 'MD5 of every block read' },
    { label: 'Mask', summary: 'no data is transparent' },
    { label: 'Crop', summary: `${CROP_PX} px border · ${CORE_PX} core` },
    { label: 'Bin', summary: '2×2 mean' },
];

export const DEFAULT_PROCESSING_RECIPE_ID = 'spread-hues';

/** The few step fields worth a slider on the panel itself; the editor holds the rest. */
export const EXPOSURE_FIELDS: ExposureField[] = [
    { kind: 'stretch', key: 'black' },
    { kind: 'stretch', key: 'white' },
    { kind: 'stretch', key: 'softness' },
    { kind: 'stretch', key: 'noiseSigmas' },
    { kind: 'display', key: 'opacity' },
];

/** Number params that must sit strictly below another of the same step: the shader divides by their span. */
export const ORDERED_PARAMS = [
    { kind: 'normalise', low: 'low', high: 'high' },
    { kind: 'stretch', low: 'black', high: 'white' },
] as const;
