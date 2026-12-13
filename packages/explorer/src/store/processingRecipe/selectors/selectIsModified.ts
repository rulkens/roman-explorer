import type { RootState } from '../../../@types/store/RootState';
import { sameValue } from '../../../utils/processingRecipe/sameValue';
import { selectSourceProcessingRecipe } from './selectSourceProcessingRecipe';

/** True when `current`'s name, mix or steps differ from the processing recipe it came from, or that processing recipe has been deleted. */
export function selectIsModified(state: RootState): boolean {
    const { name, mix, steps } = state.processingRecipe.current;
    const source = selectSourceProcessingRecipe(state);
    if (!source) return true;
    return name !== source.name || !sameValue(mix, source.mix) || !sameValue(steps, source.steps);
}
