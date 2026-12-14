import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';

/** A processing recipe's step of one kind while it is on, else undefined: an off step draws as absent. */
export function enabledStep<K extends StepKind>(
    processingRecipe: ProcessingRecipe,
    kind: K,
): Extract<Step, { kind: K }> | undefined {
    const found = processingRecipe.steps.find((step) => step.kind === kind && step.enabled);
    return found as Extract<Step, { kind: K }> | undefined;
}
