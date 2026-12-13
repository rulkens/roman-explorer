import type { StepDef } from '../../@types/recipe/StepDef';

export const NORMALISE_STEP: StepDef<'normalise'> = {
    kind: 'normalise',
    order: 2,
    required: true,
    label: 'Normalise',
    defaults: { kind: 'normalise', low: 5, high: 99.5, skyFrom: 'low', perFilter: {} },
    fields: [
        {
            type: 'number',
            key: 'low',
            label: 'Low',
            min: 0,
            max: 99,
            step: 0.5,
            scale: 'linear',
            unit: '%',
        },
        {
            type: 'number',
            key: 'high',
            label: 'High',
            min: 1,
            max: 99.5,
            step: 0.1,
            scale: 'linear',
            unit: '%',
        },
        {
            type: 'choice',
            key: 'skyFrom',
            label: 'Sky from',
            options: [
                { value: 'low', label: 'low percentile' },
                { value: 'neutral', label: 'neutral' },
            ],
        },
        { type: 'filterNumbers', key: 'perFilter', label: 'Sky', field: 'sky' },
        { type: 'filterNumbers', key: 'perFilter', label: 'Spread', field: 'spread' },
        { type: 'filterNumbers', key: 'perFilter', label: 'Gain', field: 'gain' },
    ],
    summary: (s) => `p${s.low} → p${s.high}${s.skyFrom === 'neutral' ? ' · neutral sky' : ''}`,
};
