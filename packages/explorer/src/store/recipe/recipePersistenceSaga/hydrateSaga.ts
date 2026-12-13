import { call, put } from 'redux-saga/effects';
import type { RecipeFiles } from '../../../@types/recipe/RecipeFiles';
import { loadedLibrary } from '../../../utils/recipe/loadedLibrary';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { libraryLoaded } from '../actions';
import { RECIPE_CURRENT_STORAGE_KEY, RECIPES_STORAGE_KEY } from '../recipe.constants';

// Storage that throws (blocked site data) holds nothing. Unreadable JSON comes back as its
// text, which parseRecipe then reports as an issue.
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
const listOrNone = (files: RecipeFiles) => files.list().catch((): unknown[] => []);

/** The library from both stores (the dev server's only in dev); the presets always stay. */
export function* hydrateSaga() {
    const files = yield* contextSaga('recipeFiles');
    const onDisk: unknown = files ? yield call(listOrNone, files) : [];
    const library = loadedLibrary(
        stored(RECIPES_STORAGE_KEY),
        onDisk,
        stored(RECIPE_CURRENT_STORAGE_KEY),
    );
    yield put(libraryLoaded(library));
}
