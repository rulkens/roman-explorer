import type { RootState } from '../../@types/store/RootState';
import { call, debounce, takeEvery } from 'redux-saga/effects';
import {
    recipeChosen,
    recipeDeleted,
    recipeRestored,
    recipeSaved,
    recipeSavedAs,
    recipeStored,
    stepEnabled,
    stepPatched,
    stepReset,
} from './actions';
import {
    RECIPE_CURRENT_DEBOUNCE_MS,
    RECIPE_CURRENT_STORAGE_KEY,
    RECIPES_STORAGE_KEY,
} from './recipe.constants';
import { deleteSaga } from './recipePersistenceSaga/deleteSaga';
import { hydrateSaga } from './recipePersistenceSaga/hydrateSaga';
import { rememberSaga } from './recipePersistenceSaga/rememberSaga';
import { restoreSaga } from './recipePersistenceSaga/restoreSaga';
import { saveSaga } from './recipePersistenceSaga/saveSaga';
import { selectCurrentRecipe, selectRecipeState } from './selectors';

const selectSaved = (state: RootState) => selectRecipeState(state).saved;

/**
 * Recipes live in localStorage and, in dev, as files on the server. The library loads before
 * anything is written back, so a save can never overwrite stored recipes with an empty library;
 * a click in that first round trip is dropped.
 */
export function* recipePersistenceSaga() {
    yield call(hydrateSaga);
    yield debounce(
        RECIPE_CURRENT_DEBOUNCE_MS,
        [recipeChosen.type, stepPatched.type, stepEnabled.type, stepReset.type, recipeStored.type],
        rememberSaga,
        RECIPE_CURRENT_STORAGE_KEY,
        selectCurrentRecipe,
    );
    yield takeEvery(
        [recipeStored.type, recipeDeleted.type, recipeRestored.type],
        rememberSaga,
        RECIPES_STORAGE_KEY,
        selectSaved,
    );
    yield takeEvery([recipeSaved.type, recipeSavedAs.type], saveSaga);
    yield takeEvery(recipeDeleted.type, deleteSaga);
    yield takeEvery(recipeRestored.type, restoreSaga);
}
