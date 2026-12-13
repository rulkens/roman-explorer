import type { RootState } from '../../../@types/store/RootState';
import { sameValue } from '../../../utils/recipe/sameValue';
import { PRESETS } from '../recipe.constants';

/** True when `current`'s name, mix or steps differ from the recipe it came from, or that recipe has been deleted. */
export function selectIsModified({ recipe }: RootState): boolean {
    const { id, name, mix, steps } = recipe.current;
    const source = PRESETS[id] ?? recipe.saved[id];
    if (!source) return true;
    return name !== source.name || !sameValue(mix, source.mix) || !sameValue(steps, source.steps);
}
