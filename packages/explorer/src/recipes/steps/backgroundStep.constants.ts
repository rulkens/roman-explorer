import type { StepDef } from '../../@types/recipe/StepDef';

export const BACKGROUND_STEP: StepDef<'background'> = {
    required: false,
    label: 'Background',
    defaults: { kind: 'background' },
    fields: [],
    summary: () => 'match neighbours',
};
