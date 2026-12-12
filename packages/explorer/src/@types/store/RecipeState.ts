import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { DiskStatus } from '../recipe/DiskStatus';
import type { RecipeIssue } from '../recipe/RecipeIssue';

/** `current` is the recipe being edited; `sourceId` names the preset or saved recipe it started from. */
export type RecipeState = {
    current: Recipe;
    sourceId: string;
    saved: Record<string, Recipe>;
    disk: DiskStatus;
    /** The server's answer when `disk` is 'failed'; null otherwise. */
    diskReason: string | null;
    issues: RecipeIssue[];
};
