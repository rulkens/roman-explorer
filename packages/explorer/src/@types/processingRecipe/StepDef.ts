import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepParams } from '@roman-explorer/shared/@types/processingRecipe/StepParams';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { DrawFacts } from '../mosaic/DrawFacts';
import type { FieldSpec } from './editor/FieldSpec';
import type { StepType } from './StepType';

/**
 * The registry entry for one processing recipe step kind; the editor and the parser both read it.
 * STEP_REGISTRY's key order is the step order.
 * A kind missing from a file is added as its `defaults`, enabled only when `required` (`defaultStep`).
 * `defaults` also fill any param a stored step omits.
 */
export type StepDef<K extends StepKind> = {
    /** The editor groups the rows by it, in step order within each group. */
    type: StepType;
    required: boolean;
    label: string;
    defaults: Extract<StepParams, { kind: K }>;
    fields: FieldSpec[];
    /** A fixed line under the open step's title, for what its fields alone don't say. */
    help?: string;
    /** Why an enabled step draws nothing now (a tip on its row's title says it, its fields go disabled); null = it draws. */
    idle?: (step: Extract<Step, { kind: K }>, facts: DrawFacts) => string | null;
};
