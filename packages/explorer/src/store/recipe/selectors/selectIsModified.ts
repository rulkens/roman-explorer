import type { RootState } from '../../../@types/store/RootState';
import { stepsEqual } from '../../../utils/recipe/stepsEqual';
import { PRESETS } from '../recipe.constants';

/** True when `current` differs from the recipe it came from, or that recipe has been deleted. */
export function selectIsModified({ recipe }: RootState): boolean {
    const { id } = recipe.current;
    const source = PRESETS[id] ?? recipe.saved[id];
    if (!source) return true;
    return recipe.current.name !== source.name || !stepsEqual(recipe.current.steps, source.steps);
}
