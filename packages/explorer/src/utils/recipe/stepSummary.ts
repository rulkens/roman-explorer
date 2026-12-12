import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import { STEP_REGISTRY } from '../../recipes/recipes.constants';

/** One step's registry summary; TS cannot correlate `step.kind` with its registry entry, hence the cast. */
export function stepSummary(step: Step): string {
    return (STEP_REGISTRY[step.kind].summary as (s: Step) => string)(step);
}
