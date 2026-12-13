import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import { STEP_REGISTRY } from '../../../recipes/recipes.constants';
import { recipeConflicts } from '../recipeConflicts';

/** The issue switching a step on would add (null when none, or the step is already on). */
export function enableConflict(steps: Step[], kind: StepKind): string | null {
    if (steps.some((s) => s.kind === kind)) return null;
    const existing = new Set(recipeConflicts(steps).map((issue) => issue.message));
    const added = recipeConflicts([...steps, STEP_REGISTRY[kind].defaults]).find(
        (issue) => !existing.has(issue.message),
    );
    return added?.message ?? null;
}
