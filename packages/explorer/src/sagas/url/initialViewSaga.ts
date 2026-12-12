import { call } from 'redux-saga/effects';
import { getSkyAdapter } from '../../resources/skyAdapter/skyAdapterHolder';
import { parseViewHash } from '../../utils/sky/url/parseViewHash';

/**
 * Points the sky at the view the page was opened on (`#ra=…&dec=…&fov=…`), once; no link, no move.
 * The move's own view event marks the view as moving; a link equal to the opening view emits none.
 */
export function* initialViewSaga() {
    const link = parseViewHash(window.location.hash);
    if (!link) return;
    const adapter = getSkyAdapter()!;
    yield call(adapter.setView, link);
}
