import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { DrawFacts } from '../mosaic/DrawFacts';
import type { FieldSpec } from './editor/FieldSpec';

/** One entry per step kind: the editor and the parser both read it. */
export type StepDef<K extends StepKind> = {
    kind: K;
    order: number;
    required: boolean;
    label: string;
    defaults: Extract<Step, { kind: K }>;
    fields: FieldSpec[];
    /** A fixed line under the open step's title, for what its fields alone don't say. */
    help?: string;
    summary: (step: Extract<Step, { kind: K }>) => string;
    /** Why an enabled step draws nothing now (its summary says it, its fields go disabled); null = it draws. */
    idle?: (step: Extract<Step, { kind: K }>, facts: DrawFacts) => string | null;
};
