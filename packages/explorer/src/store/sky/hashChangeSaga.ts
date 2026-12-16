import { eventChannel } from 'redux-saga';
import type { EventChannel } from 'redux-saga';
import { call, takeEvery } from 'redux-saga/effects';
import { parseViewHash } from '@roman-explorer/shared/utils/viewHash/parseViewHash';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { contextSaga } from '../@global/sagas/contextSaga';

function moveToHashView(adapter: SkyAdapter) {
    const link = parseViewHash(window.location.hash);
    if (link) adapter.setView(link);
}

/**
 * Points the sky at the view link in the address bar (`#ra=…&dec=…&fov=…`): the one the page was
 * opened on, then any pasted into the open tab. writeViewHashSaga uses replaceState, which never
 * fires hashchange. Dispatches nothing: the move's own view event marks the view as moving, and a
 * link equal to the current view emits none.
 */
export function* hashChangeSaga() {
    const adapter = yield* contextSaga('skyAdapter');
    yield call(moveToHashView, adapter);
    const changes: EventChannel<true> = eventChannel((emit) => {
        const onChange = () => emit(true);
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    });
    yield takeEvery(changes, function* () {
        yield call(moveToHashView, adapter);
    });
}
