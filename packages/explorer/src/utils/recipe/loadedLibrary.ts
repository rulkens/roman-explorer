import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { RecipeIssue } from '../../@types/recipe/RecipeIssue';
import type { RecipeLibrary } from '../../@types/recipe/RecipeLibrary';
import { parseRecipe } from './parseRecipe';

const isRecipe = (parsed: Recipe | RecipeIssue[] | null): parsed is Recipe =>
    !!parsed && !Array.isArray(parsed);

// Where an id is in both stores, the later `updatedAt` wins (ISO strings sort as time).
function newestById(recipes: Recipe[]): Record<string, Recipe> {
    const merged: Record<string, Recipe> = {};
    for (const recipe of recipes) {
        const held = merged[recipe.id];
        if (!held || recipe.updatedAt > held.updatedAt) merged[recipe.id] = recipe;
    }
    return merged;
}

/**
 * The library from what the two stores hold, as read: `browser` is the localStorage map by id,
 * `disk` the dev server's list, `current` the persisted current recipe (null when none). A bad
 * entry is skipped and reported: a browser value that is no map is one, a disk answer that is
 * no list holds nothing.
 */
export function loadedLibrary(browser: unknown, disk: unknown, current: unknown): RecipeLibrary {
    const browserEntries =
        browser === null
            ? []
            : typeof browser === 'object' && !Array.isArray(browser)
              ? Object.values(browser)
              : [browser];
    const parsed = [...browserEntries, ...(Array.isArray(disk) ? disk : [])].map(parseRecipe);
    const parsedCurrent = current === null ? null : parseRecipe(current);
    return {
        saved: newestById(parsed.filter(isRecipe)),
        current: isRecipe(parsedCurrent) ? parsedCurrent : null,
        issues: [...parsed, parsedCurrent].filter(Array.isArray).flat(),
    };
}
