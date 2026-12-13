import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { STEP_REGISTRY } from '../../processingRecipes/processingRecipes.constants';

/** A recipe's step of one kind, else the registry default: a parsed recipe always holds every required step. */
export function stepOf<K extends StepKind>(
    recipe: ProcessingRecipe,
    kind: K,
): Extract<Step, { kind: K }> {
    const found = recipe.steps.find((step) => step.kind === kind);
    return (found ?? STEP_REGISTRY[kind].defaults) as Extract<Step, { kind: K }>;
}
