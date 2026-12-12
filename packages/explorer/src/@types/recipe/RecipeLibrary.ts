import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { RecipeIssue } from './RecipeIssue';

/** What both stores hold once read: the saved recipes by id, the persisted current, and every bad entry. */
export type RecipeLibrary = {
    saved: Record<string, Recipe>;
    current: Recipe | null;
    issues: RecipeIssue[];
};
