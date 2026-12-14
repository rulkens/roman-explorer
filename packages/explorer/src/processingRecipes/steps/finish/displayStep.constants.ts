import type { StepDef } from '../../../@types/processingRecipe/StepDef';

export const DISPLAY_STEP: StepDef<'display'> = {
    type: 'finish',
    required: true,
    label: 'Display',
    defaults: { kind: 'display', gain: 1 },
    fields: [
        { type: 'number', key: 'gain', label: 'Gain', min: 0.1, max: 10, step: 0.05, scale: 'log' },
    ],
};
