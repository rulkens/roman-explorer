import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { DiskStatus } from '../recipe/DiskStatus';
import type { RecipeIssue } from '../recipe/RecipeIssue';

/**
 * The recipe slice: the recipe being edited, the saved ones, and how the last save went.
 * `current`'s id names the preset or saved recipe it started from.
 * `saved` holds the user's recipes by id; the presets are not among them.
 * `issues` are the bad entries the library load skipped.
 */
export type RecipeState = {
    current: Recipe;
    saved: Record<string, Recipe>;
    disk: DiskStatus;
    /** The server's answer when `disk` is 'failed'; null otherwise. */
    diskReason: string | null;
    issues: RecipeIssue[];
};
