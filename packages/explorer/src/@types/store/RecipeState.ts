import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { DiskStatus } from '../recipe/DiskStatus';
import type { RecipeIssue } from '../recipe/RecipeIssue';

/**
 * The recipe slice: the recipe being edited and the visitor's saved recipes.
 * `sourceId` names the preset or saved recipe `current` started from.
 * `saved` holds the visitor's recipes by id; the presets are not in it.
 * `issues` are why parts of the loaded library could not be used.
 */
export type RecipeState = {
    current: Recipe;
    sourceId: string;
    saved: Record<string, Recipe>;
    disk: DiskStatus;
    issues: RecipeIssue[];
};
