import { processingRecipeDeleted } from '../actions';
import { writeToDiskSaga } from './writeToDiskSaga';

export function* deleteSaga({ payload: id }: ReturnType<typeof processingRecipeDeleted>) {
    yield* writeToDiskSaga((files) => files.remove(id));
}
