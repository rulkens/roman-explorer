import type { StepDef } from '../../@types/recipe/editor/StepDef';

export const FADE_STEP: StepDef<'fade'> = {
    kind: 'fade',
    order: 3,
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
    summary: (s) => `below ${s.k}σ → sky`,
    // accumulate.wgsl skips the fade where the drawn level has no pooled σ.
    idle: (_, f) => (f.sigmaAvailable ? null : 'needs float data · nothing fades yet'),
};
