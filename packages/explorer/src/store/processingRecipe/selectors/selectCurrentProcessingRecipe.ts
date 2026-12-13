import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { RootState } from '../../../@types/store/RootState';

export function selectCurrentProcessingRecipe({ processingRecipe }: RootState): ProcessingRecipe {
    return processingRecipe.current;
}
