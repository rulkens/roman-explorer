import { select } from 'redux-saga/effects';
import type { RootState } from '../../../@types/store/RootState';

/** Writes a slice of the store to localStorage as JSON. */
export function* rememberSaga(key: string, selector: (state: RootState) => unknown) {
    const value: unknown = yield select(selector);
    localStorage.setItem(key, JSON.stringify(value));
}
