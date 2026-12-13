import { call, put } from 'redux-saga/effects';
import type { RecipeFiles } from '../../../@types/recipe/RecipeFiles';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { diskStatusChanged } from '../actions';

/**
 * One write to the dev server's recipe files, reported: a refusal carries its Response as `cause`
 * (recipeFiles). Outside dev the browser is the only store, so its copy is the whole save.
 */
export function* writeToDiskSaga(write: (files: RecipeFiles) => Promise<void>) {
    const files = yield* contextSaga('recipeFiles');
    if (!files) {
        yield put(diskStatusChanged({ status: 'saved' }));
        return;
    }
    try {
        yield call(write, files);
        yield put(diskStatusChanged({ status: 'saved' }));
    } catch (error) {
        const refused = error instanceof Error && error.cause instanceof Response;
        yield put(
            diskStatusChanged(
                refused ? { status: 'failed', reason: error.message } : { status: 'unreachable' },
            ),
        );
    }
}
