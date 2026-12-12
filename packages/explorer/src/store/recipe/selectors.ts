import type { ColourStep } from '@roman-explorer/shared/@types/recipe/ColourStep';
import type { DisplayStep } from '@roman-explorer/shared/@types/recipe/DisplayStep';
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

export function selectDisplayStep({ recipe }: RootState): DisplayStep {
    return stepOf(recipe.current, 'display');
}

/** True when `current` differs from the recipe it came from, or that recipe has been deleted. */
export function selectIsModified({ recipe }: RootState): boolean {
    const source = PRESETS[recipe.sourceId] ?? recipe.saved[recipe.sourceId];
    if (!source) return true;
    return recipe.current.name !== source.name || !stepsEqual(recipe.current.steps, source.steps);
}
