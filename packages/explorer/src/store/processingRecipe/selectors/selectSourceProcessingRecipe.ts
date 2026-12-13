import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { RootState } from '../../../@types/store/RootState';
import { PRESETS } from '../processingRecipe.constants';

/** The preset or saved processing recipe `current` came from; undefined once that one is deleted. The slice's reset reads it too. */
export function selectSourceProcessingRecipe({
    processingRecipe,
}: Pick<RootState, 'processingRecipe'>): ProcessingRecipe | undefined {
    const { id } = processingRecipe.current;
    return PRESETS[id] ?? processingRecipe.saved[id];
}
