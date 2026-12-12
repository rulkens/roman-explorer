import type { RecipeState } from '../../../@types/store/RecipeState';
import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import { put, select } from 'redux-saga/effects';
import { bakeColours } from '../../../utils/recipe/bakeColours';
import { currentMixSaga } from '../../mosaic/mosaicSaga/currentMixSaga';
import { recipeSaved, recipeSavedAs, recipeStored } from '../actions';
import { selectCurrentRecipe, selectRecipeState } from '../selectors';
import { writeToDiskSaga } from './writeToDiskSaga';

/**
 * Save overwrites the user-saved recipe `current` came from (a preset is never overwritten; the
 * reducers keep `current.id` equal to `sourceId`); Save as makes a new one. Both bake the mix's
 * picks in, store, then write the file.
 */
export function* saveSaga(
    action: ReturnType<typeof recipeSaved> | ReturnType<typeof recipeSavedAs>,
) {
    const current: Recipe = yield select(selectCurrentRecipe);
    const { saved }: RecipeState = yield select(selectRecipeState);
    const updatedAt = new Date().toISOString();
    let recipe: Recipe;
    if (recipeSavedAs.match(action))
        recipe = { ...current, id: crypto.randomUUID(), name: action.payload, updatedAt };
    else if (saved[current.id]) recipe = { ...current, updatedAt };
    else return;

    const baked = bakeColours(recipe, yield* currentMixSaga());
    yield put(recipeStored(baked));
    yield* writeToDiskSaga((files) => files.put(baked));
}
