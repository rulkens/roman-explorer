import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';

/** The filter a processing recipe's luminance step names, the one that takes no hue; null without the step. */
export function luminanceFilter(processingRecipe: ProcessingRecipe): FilterId | null {
    return processingRecipe.steps.find((step) => step.kind === 'luminance')?.filter ?? null;
}
