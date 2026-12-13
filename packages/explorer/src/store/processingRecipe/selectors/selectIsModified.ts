import type { RootState } from '../../../@types/store/RootState';
import { sameValue } from '../../../utils/processingRecipe/sameValue';
import { PRESETS } from '../processingRecipe.constants';

/** True when `current`'s name, mix or steps differ from the processing recipe it came from, or that processing recipe has been deleted. */
export function selectIsModified({ processingRecipe }: RootState): boolean {
    const { id, name, mix, steps } = processingRecipe.current;
    const source = PRESETS[id] ?? processingRecipe.saved[id];
    if (!source) return true;
    return name !== source.name || !sameValue(mix, source.mix) || !sameValue(steps, source.steps);
}
