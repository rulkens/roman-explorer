import type { RecipeState } from '../../../@types/store/RecipeState';
import type { RootState } from '../../../@types/store/RootState';

/** The slice state itself: immer keeps its reference until something in it changes. */
export function selectRecipeState({ recipe }: RootState): RecipeState {
    return recipe;
}
