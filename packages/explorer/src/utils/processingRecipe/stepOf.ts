import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { STEP_REGISTRY } from '../../processingRecipes/processingRecipes.constants';

/** A processing recipe's step of one kind, else the registry default: a parsed processing recipe always holds every required step. */
export function stepOf<K extends StepKind>(
    processingRecipe: ProcessingRecipe,
    kind: K,
): Extract<Step, { kind: K }> {
    const found = processingRecipe.steps.find((step) => step.kind === kind);
    return (found ?? STEP_REGISTRY[kind].defaults) as Extract<Step, { kind: K }>;
}
