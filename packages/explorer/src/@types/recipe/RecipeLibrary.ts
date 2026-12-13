import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { RecipeIssue } from './RecipeIssue';

/**
 * The recipes read from both stores (localStorage and the dev server's files), merged.
 * `saved` is by id, the newer `updatedAt` winning; `current` is the persisted current recipe.
 * `issues` lists every bad entry, which was skipped.
 */
export type RecipeLibrary = {
    saved: Record<string, Recipe>;
    current: Recipe | null;
    issues: RecipeIssue[];
};
