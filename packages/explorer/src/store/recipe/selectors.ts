import type { ColourStep } from '@roman-explorer/shared/@types/recipe/steps/ColourStep';
import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { RecipeState } from '../../@types/store/RecipeState';
import type { RootState } from '../../@types/store/RootState';
import { stepOf } from '../../utils/recipe/stepOf';
import { stepsEqual } from '../../utils/recipe/stepsEqual';
import { PRESETS } from './recipe.constants';

export function selectCurrentRecipe({ recipe }: RootState): Recipe {
    return recipe.current;
}

/** The slice state itself: immer keeps its reference until something in it changes. */
export function selectRecipeState({ recipe }: RootState): RecipeState {
    return recipe;
}

export function selectColourStep({ recipe }: RootState): ColourStep {
    return stepOf(recipe.current, 'colour');
}

/** The user-saved recipes by id, as persisted; the presets are not among them. */
export function selectSaved({ recipe }: RootState): Record<string, Recipe> {
    return recipe.saved;
}

/** True when `current` differs from the recipe it came from, or that recipe has been deleted. */
export function selectIsModified({ recipe }: RootState): boolean {
    const { id } = recipe.current;
    const source = PRESETS[id] ?? recipe.saved[id];
    if (!source) return true;
    return recipe.current.name !== source.name || !stepsEqual(recipe.current.steps, source.steps);
}
