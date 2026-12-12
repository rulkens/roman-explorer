import { put } from 'redux-saga/effects';
import { debugOpened } from './actions';
import { parseDebugHash } from '../../utils/sky/url/parseDebugHash';

/** Opens the debug toolbar when the page was opened on `#debug`. */
export function* debugHashSaga() {
    if (parseDebugHash(window.location.hash)) yield put(debugOpened());
}
