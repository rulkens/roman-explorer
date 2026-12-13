import { call, put } from 'redux-saga/effects';
import type { ProcessingRecipeFiles } from '../../../@types/processingRecipe/ProcessingRecipeFiles';
import { loadedLibrary } from '../../../utils/processingRecipe/loadedLibrary';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { libraryLoaded } from '../actions';
import {
    PROCESSING_RECIPE_CURRENT_STORAGE_KEY,
    PROCESSING_RECIPES_STORAGE_KEY,
} from '../processingRecipe.constants';

// Storage that throws (blocked site data) holds nothing. Unreadable JSON comes back as its
// text, which parseProcessingRecipe then reports as an issue.
function stored(key: string): unknown {
    let text: string | null;
    try {
        text = localStorage.getItem(key);
    } catch {
        return null;
    }
    if (text === null) return null;
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

// Unreachable or refusing, the dev server just adds nothing: the browser's copy stands alone.
const listOrNone = (files: ProcessingRecipeFiles) => files.list().catch((): unknown[] => []);

/** The library from both stores (the dev server's only in dev); the presets always stay. */
export function* hydrateSaga() {
    const files = yield* contextSaga('processingRecipeFiles');
    const onDisk: unknown = files ? yield call(listOrNone, files) : [];
    const library = loadedLibrary(
        stored(PROCESSING_RECIPES_STORAGE_KEY),
        onDisk,
        stored(PROCESSING_RECIPE_CURRENT_STORAGE_KEY),
    );
    yield put(libraryLoaded(library));
}
