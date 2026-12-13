import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { RootState } from '../../../@types/store/RootState';

export function selectCurrentRecipe({ recipe }: RootState): Recipe {
    return recipe.current;
}
