import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import { call, put } from 'redux-saga/effects';
import type { RecipeFiles } from '../../../@types/recipe/RecipeFiles';
import type { RecipeIssue } from '../../../@types/recipe/RecipeIssue';
import { newestById } from '../../../utils/recipe/newestById';
import { parseRecipe } from '../../../utils/recipe/parseRecipe';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { libraryLoaded } from '../actions';
import { RECIPE_CURRENT_STORAGE_KEY, RECIPES_STORAGE_KEY } from '../recipe.constants';

// Unreadable JSON comes back as its text, which parseRecipe then reports as an issue.
function stored(key: string): unknown {
    const text = localStorage.getItem(key);
    if (text === null) return null;
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

const isRecipe = (parsed: Recipe | RecipeIssue[] | null): parsed is Recipe =>
    !!parsed && !Array.isArray(parsed);
const byId = (parsed: (Recipe | RecipeIssue[])[]) =>
    Object.fromEntries(parsed.filter(isRecipe).map((recipe) => [recipe.id, recipe]));

// Unreachable or refusing, the dev server just adds nothing: the browser's copy stands alone.
const listOrNone = (files: RecipeFiles) => files.list().catch((): unknown[] => []);

/** The library from both stores, newest per id; a bad entry is skipped and reported, the presets stay. */
export function* hydrateSaga() {
    const files = yield* contextSaga('recipeFiles');
    const onDisk: unknown[] = yield call(listOrNone, files);
    const inBrowser = stored(RECIPES_STORAGE_KEY) ?? {};
    const browserEntries =
        typeof inBrowser === 'object' && !Array.isArray(inBrowser)
            ? Object.values(inBrowser as object)
            : [inBrowser];
    const fromDisk = onDisk.map(parseRecipe);
    const fromBrowser = browserEntries.map(parseRecipe);
    const storedCurrent = stored(RECIPE_CURRENT_STORAGE_KEY);
    const current = storedCurrent === null ? null : parseRecipe(storedCurrent);

    yield put(
        libraryLoaded({
            saved: newestById(byId(fromBrowser), byId(fromDisk)),
            current: isRecipe(current) ? current : null,
            issues: [...fromBrowser, ...fromDisk, current].filter(Array.isArray).flat(),
        }),
    );
}
