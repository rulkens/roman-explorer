import { put } from 'redux-saga/effects';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { viewMoved } from '../store/sky/skySlice';
import { parseViewHash } from '../utils/sky/parseViewHash';

/** Points the sky at the view the page was opened on (`#ra=…&dec=…&fov=…`), once; no link, no move. */
export function* initialViewSaga() {
    const link = parseViewHash(window.location.hash);
    if (!link) return;
    yield put(viewMoved());
    getSkyAdapter()!.setView(link);
}
