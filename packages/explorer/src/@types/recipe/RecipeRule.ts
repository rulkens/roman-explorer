import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { RecipeIssue } from './RecipeIssue';

/**
 * One cross-step rule of a recipe (RECIPE_RULES): the issue the steps break, or null.
 * The issue's `step` is the index in the given list, else null.
 */
export type RecipeRule = (steps: Step[]) => RecipeIssue | null;
