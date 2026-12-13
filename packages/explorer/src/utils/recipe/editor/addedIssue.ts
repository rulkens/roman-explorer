import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { RecipeIssue } from '../../../@types/recipe/RecipeIssue';
import { recipeConflicts } from '../recipeConflicts';

/** The first issue `after` has that `before` lacks (compared by message): an edit is blamed only for what it adds. */
export function addedIssue(before: Step[], after: Step[]): RecipeIssue | undefined {
    const existing = new Set(recipeConflicts(before).map((issue) => issue.message));
    return recipeConflicts(after).find((issue) => !existing.has(issue.message));
}
