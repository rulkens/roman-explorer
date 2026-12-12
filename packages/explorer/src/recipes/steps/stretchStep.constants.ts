import type { StepDef } from '../../@types/recipe/StepDef';

export const STRETCH_STEP: StepDef<'stretch'> = {
    kind: 'stretch',
    order: 3,
    required: true,
    label: 'Stretch',
    defaults: { kind: 'stretch', curve: 'asinh', black: 0, white: 1, softness: 0.05 },
    fields: [
        {
            type: 'choice',
            key: 'curve',
            label: 'Curve',
            options: [
                { value: 'asinh', label: 'asinh' },
                { value: 'linear', label: 'linear' },
                { value: 'log', label: 'log' },
            ],
        },
        {
            type: 'number',
            key: 'black',
            label: 'Black',
            min: 0,
            max: 1,
            step: 0.01,
            scale: 'linear',
        },
        {
            type: 'number',
            key: 'white',
            label: 'White',
            min: 0,
            max: 1,
            step: 0.01,
            scale: 'linear',
        },
        {
            type: 'number',
            key: 'softness',
            label: 'Softness',
            min: 0.001,
            max: 1,
            step: 0.001,
            scale: 'log',
        },
    ],
    summary: (s) => (s.curve === 'linear' ? 'linear' : `${s.curve} · soft ${s.softness}`),
};
