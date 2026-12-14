import type { StepDef } from '../../../@types/processingRecipe/StepDef';

export const BACKGROUND_STEP: StepDef<'background'> = {
    required: false,
    label: 'Background',
    defaults: { kind: 'background' },
    fields: [],
};
