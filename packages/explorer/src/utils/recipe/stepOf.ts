import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import { STEP_REGISTRY } from '../../recipes/recipes.constants';

/** A recipe's step of one kind, else the registry default: a parsed recipe always holds every required step. */
export function stepOf<K extends StepKind>(recipe: Recipe, kind: K): Extract<Step, { kind: K }> {
    const found = recipe.steps.find((step) => step.kind === kind);
    return (found ?? STEP_REGISTRY[kind].defaults) as Extract<Step, { kind: K }>;
}
