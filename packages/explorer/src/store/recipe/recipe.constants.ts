import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { RecipeState } from '../../@types/store/RecipeState';
import { PRESET_RECIPES } from '../../recipes/presets/presets.constants';
import { DEFAULT_RECIPE_ID } from '../../recipes/recipes.constants';
import { parseRecipe } from '../../utils/recipe/parseRecipe';

/** The presets by id, read-only; parseRecipe.test pins that every one parses. */
export const PRESETS: Record<string, Recipe> = Object.fromEntries(
    PRESET_RECIPES.map(parseRecipe)
        .filter((parsed): parsed is Recipe => !Array.isArray(parsed))
        .map((recipe) => [recipe.id, recipe]),
);

export const RECIPE_INITIAL_STATE: RecipeState = {
    current: PRESETS[DEFAULT_RECIPE_ID],
    sourceId: DEFAULT_RECIPE_ID,
    saved: {},
    disk: 'unknown',
    diskReason: null,
    issues: [],
};

export const RECIPES_STORAGE_KEY = 'roman-explorer:recipes';
export const RECIPE_CURRENT_STORAGE_KEY = 'roman-explorer:recipe-current';
/** `current` reaches localStorage this long after its last change, not on every slider tick. */
export const RECIPE_CURRENT_DEBOUNCE_MS = 500;
