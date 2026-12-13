import type { StepDef } from '../../@types/recipe/editor/StepDef';

export const BACKGROUND_STEP: StepDef<'background'> = {
    kind: 'background',
    order: 1,
    required: false,
    label: 'Background',
    defaults: { kind: 'background' },
    fields: [],
    summary: () => 'match neighbours',
};
/** The background row says how many tile offsets the neighbours gave; the step itself holds none. */
export const backgroundSummary = (summary: string, offsets: number) =>
    `${summary} · ${offsets} ${offsets === 1 ? 'offset' : 'offsets'}`;
