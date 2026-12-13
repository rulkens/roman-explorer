import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { ProcessingRecipeIssue } from '../../@types/processingRecipe/ProcessingRecipeIssue';
import { PROCESSING_RECIPE_RULES } from '../../processingRecipes/processingRecipeRules.constants';

/** Every cross-step rule the steps break; `step` indexes `steps`. */
export function processingRecipeConflicts(steps: Step[]): ProcessingRecipeIssue[] {
    return PROCESSING_RECIPE_RULES.flatMap((rule) => rule(steps) ?? []);
}
