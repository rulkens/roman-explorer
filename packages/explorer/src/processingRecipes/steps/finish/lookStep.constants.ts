import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import type { StepDef } from '../../../@types/processingRecipe/StepDef';
import { LOOK_MACROS } from '../../look.constants';

export const LOOK_STEP: StepDef<'look'> = {
    required: true,
    label: 'Look',
    defaults: {
        kind: 'look',
        brightness: 0,
        contrast: 0,
        colour: 0,
        background: 0,
        stars: 0,
        nebula: 0,
    },
    fields: Object.entries(LOOK_MACROS).map(([key, { label }]): FieldSpec => ({
        type: 'number',
        key,
        label,
        min: -1,
        max: 1,
        step: 0.05,
        scale: 'linear',
    })),
};
