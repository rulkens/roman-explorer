import type { StepDef } from '../../@types/processingRecipe/StepDef';
import { IMAGING_FILTERS } from '../../utils/filters/filters.constants';

export const LUMINANCE_STEP: StepDef<'luminance'> = {
    required: false,
    label: 'Luminance',
    defaults: { kind: 'luminance', filter: 'F146', amount: 1 },
    fields: [
        {
            type: 'choice',
            key: 'filter',
            label: 'Filter',
            options: IMAGING_FILTERS.map(({ id }) => ({ value: id, label: id })),
        },
        {
            type: 'number',
            key: 'amount',
            label: 'Amount',
            min: 0,
            max: 1,
            step: 0.05,
            scale: 'linear',
        },
    ],
    summary: (s) => `${s.filter} · ${Math.round(s.amount * 100)} %`,
    idle: (s, f) => (f.mixed.includes(s.filter) ? null : `${s.filter} is not in the mix`),
};
