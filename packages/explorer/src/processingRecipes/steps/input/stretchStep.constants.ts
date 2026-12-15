import type { StepDef } from '../../../@types/processingRecipe/StepDef';

/** Exposure's reach either way, in stops. */
export const MAX_EXPOSURE_STOPS = 3;

export const STRETCH_STEP: StepDef<'stretch'> = {
    type: 'input',
    required: true,
    label: 'Stretch',
    defaults: {
        kind: 'stretch',
        curve: 'asinh',
        exposure: 0,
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
            key: 'exposure',
            label: 'Exposure',
            min: -MAX_EXPOSURE_STOPS,
            max: MAX_EXPOSURE_STOPS,
            step: 0.1,
            scale: 'linear',
            unit: ' stops',
            neutral: 0,
            hint: '×2 per stop on every filter, before the curve',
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
};
