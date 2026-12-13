import type { ProcessingRecipeRule } from '../@types/processingRecipe/ProcessingRecipeRule';
import { colourMapNeedsAdd } from '../utils/processingRecipe/colourMapNeedsAdd';
import { needsHues } from '../utils/processingRecipe/needsHues';

/** Rules that span steps; parseProcessingRecipe rejects a breach and the editor disables the pick that would add one. */
export const PROCESSING_RECIPE_RULES: ProcessingRecipeRule[] = [
    colourMapNeedsAdd,
    needsHues('luminance'),
    needsHues('balance'),
];
