import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { ProcessingRecipeState } from '../../@types/store/slices/ProcessingRecipeState';
import { PRESET_PROCESSING_RECIPES } from '../../processingRecipes/presets/presets.constants';
import { DEFAULT_PROCESSING_RECIPE_ID } from '../../processingRecipes/processingRecipes.constants';
import { parseProcessingRecipe } from '../../utils/processingRecipe/parseProcessingRecipe';

/** The presets by id, read-only; parseProcessingRecipe.test pins that every one parses. */
export const PRESETS: Record<string, ProcessingRecipe> = Object.fromEntries(
    PRESET_PROCESSING_RECIPES.map(parseProcessingRecipe)
        .filter((parsed): parsed is ProcessingRecipe => !Array.isArray(parsed))
        .map((processingRecipe) => [processingRecipe.id, processingRecipe]),
);

export const PROCESSING_RECIPE_INITIAL_STATE: ProcessingRecipeState = {
    current: PRESETS[DEFAULT_PROCESSING_RECIPE_ID],
    saved: {},
    disk: 'unknown',
    diskReason: null,
    issues: [],
};

export const PROCESSING_RECIPES_STORAGE_KEY = 'roman-explorer:processing-recipes';
export const PROCESSING_RECIPE_CURRENT_STORAGE_KEY = 'roman-explorer:processing-recipe-current';
/** `current` reaches localStorage this long after its last change, not on every slider tick. */
export const PROCESSING_RECIPE_CURRENT_DEBOUNCE_MS = 500;
