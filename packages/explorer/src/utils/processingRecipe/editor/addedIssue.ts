import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { ProcessingRecipeIssue } from '../../../@types/processingRecipe/ProcessingRecipeIssue';
import { processingRecipeConflicts } from '../processingRecipeConflicts';

/** The first issue `after` has that `before` lacks (compared by message): an edit is blamed only for what it adds. */
export function addedIssue(before: Step[], after: Step[]): ProcessingRecipeIssue | undefined {
    const existing = new Set(processingRecipeConflicts(before).map((issue) => issue.message));
    return processingRecipeConflicts(after).find((issue) => !existing.has(issue.message));
}
