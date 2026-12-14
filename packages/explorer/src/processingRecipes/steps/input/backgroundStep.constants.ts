import type { StepDef } from '../../../@types/processingRecipe/StepDef';

export const BACKGROUND_STEP: StepDef<'background'> = {
    type: 'input',
    required: false,
    label: 'Background',
    defaults: { kind: 'background' },
    fields: [],
};
