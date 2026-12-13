import { call, debounce, takeEvery } from 'redux-saga/effects';
import {
    processingRecipeDeleted,
    processingRecipeRestored,
    processingRecipeSaved,
    processingRecipeSavedAs,
    processingRecipeStored,
} from './actions';
import {
    PROCESSING_RECIPE_CURRENT_DEBOUNCE_MS,
    PROCESSING_RECIPE_CURRENT_STORAGE_KEY,
    PROCESSING_RECIPES_STORAGE_KEY,
} from './processingRecipe.constants';
import { CURRENT_WRITERS } from './processingRecipeWriters.constants';
import { deleteSaga } from './processingRecipePersistenceSaga/deleteSaga';
import { hydrateSaga } from './processingRecipePersistenceSaga/hydrateSaga';
import { rememberSaga } from './processingRecipePersistenceSaga/rememberSaga';
import { restoreSaga } from './processingRecipePersistenceSaga/restoreSaga';
import { saveSaga } from './processingRecipePersistenceSaga/saveSaga';
import { selectCurrentProcessingRecipe } from './selectors/selectCurrentProcessingRecipe';
import { selectSaved } from './selectors/selectSaved';

/**
 * ProcessingRecipes live in localStorage and, in dev, as files on the server. The library loads before
 * anything is written back, so a save can never overwrite stored processing recipes with an empty library;
 * a click in that first round trip is dropped.
 */
export function* processingRecipePersistenceSaga() {
    yield call(hydrateSaga);
    yield debounce(
        PROCESSING_RECIPE_CURRENT_DEBOUNCE_MS,
        CURRENT_WRITERS,
        rememberSaga,
        PROCESSING_RECIPE_CURRENT_STORAGE_KEY,
        selectCurrentProcessingRecipe,
    );
    yield takeEvery(
        [processingRecipeStored.type, processingRecipeDeleted.type, processingRecipeRestored.type],
        rememberSaga,
        PROCESSING_RECIPES_STORAGE_KEY,
        selectSaved,
    );
    yield takeEvery([processingRecipeSaved.type, processingRecipeSavedAs.type], saveSaga);
    yield takeEvery(processingRecipeDeleted.type, deleteSaga);
    yield takeEvery(processingRecipeRestored.type, restoreSaga);
}
