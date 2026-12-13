import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { RecipeIssue } from '../../@types/recipe/RecipeIssue';
import { RECIPE_RULES } from '../../recipes/recipeRules.constants';

/** Every cross-step rule the steps break; `step` indexes `steps`. */
export function recipeConflicts(steps: Step[]): RecipeIssue[] {
    return RECIPE_RULES.flatMap((rule) => rule(steps) ?? []);
}
