import { eventChannel } from 'redux-saga';
import type { EventChannel } from 'redux-saga';
import { call, takeEvery } from 'redux-saga/effects';
import { parseViewHash } from '../../utils/sky/url/parseViewHash';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { contextSaga } from '../@global/sagas/contextSaga';

function moveToHashView(adapter: SkyAdapter) {
    const link = parseViewHash(window.location.hash);
    if (link) adapter.setView(link);
}

/** A view link pasted into the open tab moves the sky; writeViewHashSaga uses replaceState, which never fires hashchange. */
export function* hashChangeSaga() {
    const adapter = yield* contextSaga('skyAdapter');
    const changes: EventChannel<true> = eventChannel((emit) => {
        const onChange = () => emit(true);
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    });
    yield takeEvery(changes, function* () {
        yield call(moveToHashView, adapter);
    });
}
