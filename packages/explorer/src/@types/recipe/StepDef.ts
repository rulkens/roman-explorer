import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { DrawFacts } from '../mosaic/DrawFacts';
import type { FieldSpec } from './FieldSpec';

/** One entry per step kind: the editor and the parser both read it. */
export type StepDef<K extends StepKind> = {
    kind: K;
    order: number;
    required: boolean;
    label: string;
    defaults: Extract<Step, { kind: K }>;
    fields: FieldSpec[];
    summary: (step: Extract<Step, { kind: K }>) => string;
    /** Why an enabled step draws nothing now (shown beside its summary and under its fields); null = it draws. */
    idle?: (step: Extract<Step, { kind: K }>, facts: DrawFacts) => string | null;
};
