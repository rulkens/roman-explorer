import { all, call } from 'redux-saga/effects';

/** Runs `eachSaga` over `items`, at most `lanes` at once, in order; the first to throw cancels the rest. */
export function* inLanesSaga<T>(items: T[], lanes: number, eachSaga: (item: T) => Generator) {
    let next = 0;
    function* laneSaga() {
        while (next < items.length) yield call(eachSaga, items[next++]);
    }
    yield all(Array.from({ length: Math.min(lanes, items.length) }, () => call(laneSaga)));
}
