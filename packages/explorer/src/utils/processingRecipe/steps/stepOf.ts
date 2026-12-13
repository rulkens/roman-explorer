import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { defaultStep } from './defaultStep';

/** A processing recipe's step of one kind; a hand-built one may lack it, and gets `defaultStep`. */
export function stepOf<K extends StepKind>(
    processingRecipe: ProcessingRecipe,
    kind: K,
): Extract<Step, { kind: K }> {
    const found = processingRecipe.steps.find((step) => step.kind === kind);
    return (found as Extract<Step, { kind: K }> | undefined) ?? defaultStep(kind);
}
