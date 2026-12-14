import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { StepDef } from '../../../@types/processingRecipe/StepDef';
import { IMAGING_FILTERS } from '../../../utils/filters/filters.constants';
import { widestFilter } from '../../../utils/filters/widestFilter';

export const LUMINANCE_STEP: StepDef<'luminance'> = {
    required: false,
    label: 'Luminance',
    defaults: { kind: 'luminance', filter: 'mix', amount: 1 },
    fields: [
        {
            type: 'choice',
            key: 'filter',
            label: 'Filter',
            mixedOnly: true,
            unlistedNote: (filter, offered) => {
                const standIn = widestFilter(offered.map((id) => ({ filter: id as FilterId })));
                return standIn
                    ? `${filter} isn't in this area's mix; ${standIn} stands in`
                    : `${filter} isn't in this area's mix, so luminance is off`;
            },
            options: [
                { value: 'mix', label: 'All mixed filters' },
                ...IMAGING_FILTERS.map(({ id }) => ({ value: id, label: id })),
            ],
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
