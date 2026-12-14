import type { StepDef } from '../../../@types/processingRecipe/StepDef';

export const CHROMA_STEP: StepDef<'chroma'> = {
    required: false,
    label: 'Colour noise',
    defaults: { kind: 'chroma', radius: 0.15, fade: 3 },
    fields: [
        {
            type: 'number',
            key: 'radius',
            label: 'Radius',
            min: 0.05,
            max: 2,
            step: 0.01,
            scale: 'log',
            unit: '″',
        },
        {
            type: 'number',
            key: 'fade',
            label: 'Fade',
            min: 0,
            max: 10,
            step: 0.1,
            scale: 'linear',
            unit: 'σ',
        },
    ],
};
