import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { FieldSpec } from './FieldSpec';

/**
 * The registry entry for one recipe step kind; the editor and the parser both read it.
 * `order` is where the step sits; a recipe's steps always come out in it.
 * A `required` step missing from a file is added as its `defaults`.
 * `defaults` also fill any param a stored step omits.
 * `summary` is the one-line digest of a step's settings.
 */
export type StepDef<K extends StepKind> = {
    kind: K;
    order: number;
    required: boolean;
    label: string;
    defaults: Extract<Step, { kind: K }>;
    fields: FieldSpec[];
    summary: (step: Extract<Step, { kind: K }>) => string;
};
