import type { StepDef } from '../../../@types/processingRecipe/StepDef';

export const FADE_STEP: StepDef<'fade'> = {
    type: 'input',
    required: false,
    label: 'Fade',
    defaults: { kind: 'fade', k: 2 },
    fields: [
        {
            type: 'number',
            key: 'k',
            label: 'Below',
            min: 0.5,
            max: 10,
            step: 0.5,
            scale: 'linear',
            unit: 'σ',
        },
    ],
    // accumulate/fragment.wesl skips the fade where the drawn level has no pooled σ.
    idle: (_, f) => (f.sigmaAvailable ? null : 'needs float data · nothing fades yet'),
};
