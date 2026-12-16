import type { ProcessingRecipeState } from '../../../@types/store/slices/ProcessingRecipeState';
import type { RootState } from '../../../@types/store/RootState';

/** The slice state itself: a new object after every edit to `current`. */
export function selectProcessingRecipeState({
    processingRecipe,
}: RootState): ProcessingRecipeState {
    return processingRecipe;
}
