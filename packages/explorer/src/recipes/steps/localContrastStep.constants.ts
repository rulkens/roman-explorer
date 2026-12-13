import type { StepDef } from '../../@types/recipe/editor/StepDef';

export const LOCAL_CONTRAST_STEP: StepDef<'localContrast'> = {
    kind: 'localContrast',
    order: 9,
    required: false,
    label: 'Local contrast',
    defaults: { kind: 'localContrast', radius: 20, compress: 0.5, knee: 0.25, detail: 1 },
    fields: [
        {
            type: 'number',
            key: 'radius',
            label: 'Radius',
            min: 2,
            max: 120,
            step: 0.5,
            scale: 'log',
            unit: '″',
        },
        {
            type: 'number',
            key: 'compress',
            label: 'Compress',
            min: 0,
            max: 1,
            step: 0.01,
            scale: 'linear',
        },
        { type: 'number', key: 'knee', label: 'Knee', min: 0.01, max: 1, step: 0.01, scale: 'log' },
        {
            type: 'number',
            key: 'detail',
            label: 'Detail',
            min: 0,
            max: 3,
            step: 0.05,
            scale: 'linear',
        },
    ],
    help: 'Fades out when the radius is under 2 screen px, which is wide zoom.',
    summary: (s) => `${s.radius}″ · compress ${s.compress} · detail ${s.detail}`,
};
