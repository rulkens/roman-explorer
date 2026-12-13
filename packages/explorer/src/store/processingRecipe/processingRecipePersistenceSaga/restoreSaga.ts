import { processingRecipeRestored } from '../actions';
import { writeToDiskSaga } from './writeToDiskSaga';

/** Undo of a delete: the file comes back as it was. */
export function* restoreSaga({
    payload: processingRecipe,
}: ReturnType<typeof processingRecipeRestored>) {
    yield* writeToDiskSaga((files) => files.put(processingRecipe));
}
