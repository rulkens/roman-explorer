import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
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
};
