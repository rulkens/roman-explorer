import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import type { StepDef } from '../../../@types/processingRecipe/StepDef';
import { LOOK_MACROS } from '../../look.constants';

/** Every trim's identity: the tuned steps as they are. */
const NEUTRAL_TRIM = 0;

export const LOOK_STEP: StepDef<'look'> = {
    type: 'quick',
    required: true,
    label: 'Look',
    defaults: {
        kind: 'look',
        brightness: NEUTRAL_TRIM,
        contrast: NEUTRAL_TRIM,
        colour: NEUTRAL_TRIM,
        background: NEUTRAL_TRIM,
        stars: NEUTRAL_TRIM,
        nebula: NEUTRAL_TRIM,
    },
    fields: Object.entries(LOOK_MACROS).map(([key, { label, hint }]): FieldSpec => ({
        type: 'number',
        key,
        label,
        min: -1,
        max: 1,
        step: 0.05,
        scale: 'linear',
        neutral: NEUTRAL_TRIM,
        hint,
    })),
    idle: (_, f) => (f.drawing ? null : 'needs a mosaic on the sky'),
};
