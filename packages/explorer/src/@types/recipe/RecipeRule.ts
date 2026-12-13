import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { RecipeIssue } from './RecipeIssue';

/** One cross-step rule: the issue the steps break, with `step` the index in the given list, else null. */
export type RecipeRule = (steps: Step[]) => RecipeIssue | null;
