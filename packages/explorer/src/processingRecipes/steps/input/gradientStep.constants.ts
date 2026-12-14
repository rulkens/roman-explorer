import type { StepDef } from '../../../@types/processingRecipe/StepDef';

export const GRADIENT_STEP: StepDef<'gradient'> = {
    type: 'input',
    required: false,
    label: 'Flatten gradient',
    defaults: { kind: 'gradient' },
    fields: [],
    help: "Subtracts each filter's large-scale sky. Leave off where the gradient is real (dust, extinction).",
};
