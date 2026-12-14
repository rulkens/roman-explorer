import type { StepDef } from '../../../@types/processingRecipe/StepDef';
import { IMAGING_FILTERS } from '../../../utils/filters/filters.constants';

export const LUMINANCE_STEP: StepDef<'luminance'> = {
    required: false,
    label: 'Luminance',
    defaults: { kind: 'luminance', filter: 'F146', amount: 1 },
    fields: [
        {
            type: 'choice',
            key: 'filter',
            label: 'Filter',
            mixedOnly: true,
            unlistedNote: (filter) => `${filter} isn't in this area's mix, so luminance is off`,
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
};
