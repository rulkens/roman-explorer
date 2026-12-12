import { select } from 'redux-saga/effects';
import type { RootState } from '../../../@types/store/RootState';

/** Writes a slice of the store to localStorage as JSON. */
export function* rememberSaga(key: string, selector: (state: RootState) => unknown) {
    const value: unknown = yield select(selector);
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Blocked site data or a full quota: the browser copy is lost, and the disk write
        // that follows a save still runs and reports.
    }
}
