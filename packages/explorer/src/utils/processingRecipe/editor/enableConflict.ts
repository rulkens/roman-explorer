import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { STEP_REGISTRY } from '../../../processingRecipes/processingRecipes.constants';
import { addedIssue } from './addedIssue';

/** The issue switching a step on would add (null when none, or the step is already on). */
export function enableConflict(steps: Step[], kind: StepKind): string | null {
    if (steps.some((s) => s.kind === kind)) return null;
    return addedIssue(steps, [...steps, STEP_REGISTRY[kind].defaults])?.message ?? null;
}
