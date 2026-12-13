import type { StepDef } from '../../@types/recipe/editor/StepDef';

export const COMBINE_STEP: StepDef<'combine'> = {
    kind: 'combine',
    order: 6,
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
    summary: (s) => s.mode,
};
