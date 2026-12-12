import type { StepDef } from '../../@types/recipe/StepDef';

export const DISPLAY_STEP: StepDef<'display'> = {
    kind: 'display',
    order: 6,
    required: true,
    label: 'Display',
    defaults: { kind: 'display', gain: 1, opacity: 0.8 },
    fields: [
        { type: 'number', key: 'gain', label: 'Gain', min: 0.1, max: 10, step: 0.05, scale: 'log' },
        {
            type: 'number',
            key: 'opacity',
            label: 'Opacity',
            min: 0,
            max: 1,
            step: 0.01,
            scale: 'linear',
        },
    ],
    summary: (s) => `gain ${s.gain} · ${Math.round(s.opacity * 100)} %`,
};
