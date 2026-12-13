import type { StepDef } from '../../@types/recipe/editor/StepDef';

export const STRETCH_STEP: StepDef<'stretch'> = {
    kind: 'stretch',
    order: 4,
    required: true,
    label: 'Stretch',
    defaults: {
        kind: 'stretch',
        curve: 'asinh',
        black: 0,
        white: 20,
        softness: 0.15,
        soften: 'fixed',
        noiseSigmas: 20,
    },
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
        // Normalised units, 1 = the high percentile. Galaxy cores sit far above it: white near p99.99 is ~20.
        {
            type: 'number',
            key: 'white',
            label: 'White',
            min: 0.01,
            max: 100,
            step: 0.01,
            scale: 'log',
        },
        {
            type: 'choice',
            key: 'soften',
            label: 'Soften at',
            options: [
                { value: 'fixed', label: 'fixed' },
                { value: 'noise', label: 'noise' },
            ],
        },
        {
            type: 'number',
            key: 'softness',
            label: 'Softness',
            min: 0.001,
            max: 1,
            step: 0.001,
            scale: 'log',
            showWhen: { key: 'soften', equals: 'fixed' },
        },
        {
            type: 'number',
            key: 'noiseSigmas',
            label: 'Sigmas',
            min: 0.5,
            max: 50,
            step: 0.5,
            scale: 'log',
            unit: 'σ',
            showWhen: { key: 'soften', equals: 'noise' },
            disabledNote: 'needs float data · using Softness',
        },
    ],
    summary: (s) => {
        if (s.curve === 'linear') return 'linear';
        return `${s.curve} · soft ${s.soften === 'noise' ? `${s.noiseSigmas}σ` : s.softness}`;
    },
};
