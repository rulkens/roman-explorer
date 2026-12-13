import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { ProcessingRecipeIssue } from './ProcessingRecipeIssue';

/**
 * The processing recipes read from both stores (localStorage and the dev server's files), merged.
 * `saved` is by id, the newer `updatedAt` winning; `current` is the persisted current processing recipe.
 * `issues` lists every bad entry, which was skipped.
 */
export type ProcessingRecipeLibrary = {
    saved: Record<string, ProcessingRecipe>;
    current: ProcessingRecipe | null;
    issues: ProcessingRecipeIssue[];
};
