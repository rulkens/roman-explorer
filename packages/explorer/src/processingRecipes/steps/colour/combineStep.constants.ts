import type { StepDef } from '../../../@types/processingRecipe/StepDef';

export const COMBINE_STEP: StepDef<'combine'> = {
    type: 'colour',
    required: true,
    label: 'Combine',
    defaults: { kind: 'combine', mode: 'lupton' },
    fields: [
        {
            type: 'choice',
            key: 'mode',
            label: 'Mode',
            options: [
                { value: 'lupton', label: 'Lupton' },
                { value: 'add', label: 'Add' },
                { value: 'screen', label: 'Screen' },
            ],
        },
    ],
};
