import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import { enabledStep } from './steps/enabledStep';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';

/** The filter a processing recipe's luminance step names, the one that takes no hue; null while the step is off. */
export function luminanceFilter(processingRecipe: ProcessingRecipe): FilterId | null {
    const step = enabledStep(processingRecipe, 'luminance');
    return step?.filter ?? null;
}
