import { recipeDeleted } from '../actions';
import { writeToDiskSaga } from './writeToDiskSaga';

export function* deleteSaga({ payload: id }: ReturnType<typeof recipeDeleted>) {
    yield* writeToDiskSaga((files) => files.remove(id));
}
