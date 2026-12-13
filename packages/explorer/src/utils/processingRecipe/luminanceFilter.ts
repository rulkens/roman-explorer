import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';

/** The filter a recipe's luminance step names, the one that takes no hue; null without the step. */
export function luminanceFilter(recipe: ProcessingRecipe): FilterId | null {
    return recipe.steps.find((step) => step.kind === 'luminance')?.filter ?? null;
}
