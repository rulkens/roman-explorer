import { call } from 'redux-saga/effects';

/** Runs a saga so its failure is logged and ends only that saga, never `rootSaga` and its siblings. */
export function* guardedSaga(saga: () => Generator) {
    try {
        yield call(saga);
    } catch (error) {
        console.error(`${saga.name} stopped:`, error);
    }
}
