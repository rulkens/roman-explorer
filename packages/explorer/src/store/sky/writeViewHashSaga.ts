import { eventChannel } from 'redux-saga';
import type { EventChannel } from 'redux-saga';
import { call, delay, takeLatest } from 'redux-saga/effects';
import type { SkyEvent } from '../../@types/sky/SkyEvent';
import { formatViewHash } from '@roman-explorer/shared/utils/viewHash/formatViewHash';
import { VIEW_DEBOUNCE_MS } from '../../utils/sky/sky.constants';
import type { SkyAdapter } from '../../@types/sky/SkyAdapter';
import { contextSaga } from '../@global/sagas/contextSaga';

function writeViewHash(adapter: SkyAdapter) {
    const { center, fovDeg, rotationDeg } = adapter.getView();
    const hash = formatViewHash(window.location.hash, { center, fovDeg, rotationDeg });
    // replaceState, not `location.hash =`: no history entry per pan, and no hashchange to loop back through hashChangeSaga.
    if (hash !== window.location.hash) window.history.replaceState(null, '', hash);
}

/**
 * Keeps the address bar on the view once it settles, so the page URL is always a shareable link.
 * It only reacts to view events, so it must start after hashChangeSaga: until the deep link has
 * moved the sky, nothing is written and the incoming link is never clobbered.
 */
export function* writeViewHashSaga() {
    const adapter = yield* contextSaga('skyAdapter');
    const views: EventChannel<SkyEvent> = eventChannel((emit) =>
        adapter.subscribe((event) => {
            if (event.kind === 'view') emit(event);
        }),
    );
    // takeLatest cancels the pending delay on each event: only the last of a burst writes.
    yield takeLatest(views, function* () {
        yield delay(VIEW_DEBOUNCE_MS);
        yield call(writeViewHash, adapter);
    });
}
