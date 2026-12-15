import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { ProcessingRecipeState } from '../store/slices/ProcessingRecipeState';

/**
 * The processing recipe slice as the recipe row reads it: `current` cut to its id and name.
 * A step edit changes neither, so the row is left alone while a slider moves.
 */
export type ProcessingRecipeHeader = Omit<ProcessingRecipeState, 'current'> & {
    current: Pick<ProcessingRecipe, 'id' | 'name'>;
};
