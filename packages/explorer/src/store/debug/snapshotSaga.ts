import { call, put, takeLatest } from 'redux-saga/effects';
import { writeSnapshot } from '../../api/writeSnapshot';
import { snapshotRequested, snapshotStatusChanged } from './actions';
import { snapshotSourcesSaga } from './snapshotSaga/snapshotSourcesSaga';
import { buildSnapshot } from './snapshotSaga/utils/buildSnapshot';

/** Writes what the explorer shows now to the dev server's snapshot file, and reports where or why not. */
function* takeSnapshotSaga() {
    const sources = yield* snapshotSourcesSaga();
    try {
        const path: string = yield call(writeSnapshot, buildSnapshot(sources));
        yield put(snapshotStatusChanged({ kind: 'saved', path }));
    } catch (error) {
        const refused = error instanceof Error && error.cause instanceof Response;
        yield put(
            snapshotStatusChanged(
                refused ? { kind: 'failed', reason: error.message } : { kind: 'unreachable' },
            ),
        );
    }
}

/** The debug toolbar's "Snapshot for Claude": a second click while one is saving starts over. */
export function* snapshotSaga() {
    yield takeLatest(snapshotRequested.type, takeSnapshotSaga);
}
