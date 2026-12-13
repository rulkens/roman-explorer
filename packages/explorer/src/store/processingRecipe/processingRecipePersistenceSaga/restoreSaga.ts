import { processingRecipeRestored } from '../actions';
import { writeToDiskSaga } from './writeToDiskSaga';

/** Undo of a delete: the file comes back as it was. */
export function* restoreSaga({ payload: recipe }: ReturnType<typeof processingRecipeRestored>) {
    yield* writeToDiskSaga((files) => files.put(recipe));
}
