import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';

/** The filter a recipe's luminance step names, the one that takes no hue; null without the step. */
export function luminanceFilter(recipe: Recipe): FilterId | null {
    return recipe.steps.find((step) => step.kind === 'luminance')?.filter ?? null;
}
