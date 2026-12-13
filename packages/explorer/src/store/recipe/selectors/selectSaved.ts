import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { RootState } from '../../../@types/store/RootState';

/** The user-saved recipes by id, as persisted; the presets are not among them. */
export function selectSaved({ recipe }: RootState): Record<string, Recipe> {
    return recipe.saved;
}
