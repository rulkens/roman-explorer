import type { RecipeRule } from '../@types/recipe/RecipeRule';
import { colourMapNeedsAdd } from '../utils/recipe/colourMapNeedsAdd';
import { needsHues } from '../utils/recipe/needsHues';

/** Rules that span steps; parseRecipe rejects a breach and the editor disables the pick that would add one. */
export const RECIPE_RULES: RecipeRule[] = [
    colourMapNeedsAdd,
    needsHues('luminance'),
    needsHues('balance'),
];
