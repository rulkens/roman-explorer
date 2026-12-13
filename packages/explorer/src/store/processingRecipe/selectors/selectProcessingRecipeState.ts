import type { ProcessingRecipeState } from '../../../@types/store/ProcessingRecipeState';
import type { RootState } from '../../../@types/store/RootState';

/** The slice state itself: immer keeps its reference until something in it changes. */
export function selectProcessingRecipeState({
    processingRecipe,
}: RootState): ProcessingRecipeState {
    return processingRecipe;
}
