import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { StepType } from '../../../@types/processingRecipe/StepType';

export const PREPARE_HEADING = 'Prepare';
export const RENDER_HEADING = 'Render';
/** Each step type's heading under Render, keyed in the order the groups are listed; null = no heading. */
export const STEP_TYPE_HEADINGS: Record<StepType, string | null> = {
    quick: null,
    input: 'Input',
    colour: 'Colour',
    finish: 'Finish',
};
export const STEP_TYPES = Object.keys(STEP_TYPE_HEADINGS) as StepType[];
/** The row open when the editor mounts: the look's trims, the first thing to reach for. */
export const OPENED_FIRST: StepKind = 'look';
