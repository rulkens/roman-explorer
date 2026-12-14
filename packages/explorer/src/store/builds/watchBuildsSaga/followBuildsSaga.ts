import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { buffers, eventChannel } from 'redux-saga';
import type { EventChannel } from 'redux-saga';
import { put, take } from 'redux-saga/effects';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { buildArrived, buildsWatched } from '../actions';

/**
 * Keeps the builds slice on the dev server's builds of `coadds` for as long as the scene that forked
 * it runs; cancelling the scene closes the stream. No coadds clears the slice and opens nothing.
 */
export function* followBuildsSaga(coadds: string[]) {
    yield put(buildsWatched(coadds));
    const source = yield* contextSaga('buildProgressSource');
    if (!source || coadds.length === 0) return;
    // Buffered, so no event (a `done` above all) is dropped while a put is in flight.
    const builds: EventChannel<CoaddBuild> = eventChannel(
        (emit) => source.subscribe(coadds, emit),
        buffers.expanding(),
    );
    try {
        while (true) {
            const build: CoaddBuild = yield take(builds);
            yield put(buildArrived(build));
        }
    } finally {
        builds.close();
    }
}
