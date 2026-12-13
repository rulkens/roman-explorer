import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { RootState } from '../../../@types/store/RootState';

/** The user-saved processing recipes by id, as persisted; the presets are not among them. */
export function selectSaved({ processingRecipe }: RootState): Record<string, ProcessingRecipe> {
    return processingRecipe.saved;
}
