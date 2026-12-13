import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import { put, select } from 'redux-saga/effects';
import { processingRecipeSaved, processingRecipeSavedAs, processingRecipeStored } from '../actions';
import { selectCurrentProcessingRecipe } from '../selectors/selectCurrentProcessingRecipe';
import { selectSaved } from '../selectors/selectSaved';
import { writeToDiskSaga } from './writeToDiskSaga';

/**
 * Save overwrites the user-saved recipe `current` came from (a preset is never overwritten);
 * Save as makes a new one. Both store `current`, its mix included, then write the file.
 */
export function* saveSaga(
    action: ReturnType<typeof processingRecipeSaved> | ReturnType<typeof processingRecipeSavedAs>,
) {
    const current: ProcessingRecipe = yield select(selectCurrentProcessingRecipe);
    const saved: Record<string, ProcessingRecipe> = yield select(selectSaved);
    const updatedAt = new Date().toISOString();
    let recipe: ProcessingRecipe;
    if (processingRecipeSavedAs.match(action))
        recipe = { ...current, id: crypto.randomUUID(), name: action.payload, updatedAt };
    else if (saved[current.id]) recipe = { ...current, updatedAt };
    else return;

    yield put(processingRecipeStored(recipe));
    yield* writeToDiskSaga((files) => files.put(recipe));
}
