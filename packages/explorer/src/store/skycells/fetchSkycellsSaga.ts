import { call, cancelled, put } from 'redux-saga/effects';
import type { SkycellsResponse } from '@roman-explorer/api/@types/SkycellsResponse';
import type { FetchTarget } from '../../@types/skycells/FetchTarget';
import { fetchSkycells } from '../../api/fetchSkycells';
import { mergeSkycells } from '../../services/skycellCache/skycellCache';
import {
    skycellsCached,
    skycellsCancelled,
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from './actions';
import { missingRanges } from '../../utils/sky/missingRanges';
import { FAILED_HINT } from './skycells.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { contextSaga } from '../@global/sagas/contextSaga';

/**
 * Fetches the ranges the cache lacks and reports on `target`'s own status. A tooWide answer
 * records nothing, so zooming in asks again; a cancelled fetch ends its loading state.
 */
export function* fetchMissingSaga(ranges: Vec2[], target: FetchTarget) {
    const cache = yield* contextSaga('skycellCache');
    const missing = missingRanges(ranges, cache.fetchedRanges);
    if (missing.length === 0) {
        yield put(skycellsCached(target));
        return;
    }
    yield put(skycellsRequested(target));
    const controller = new AbortController();
    try {
        const answer: SkycellsResponse = yield call(fetchSkycells, missing, controller.signal);
        if ('tooWide' in answer) {
            yield put(skycellsTooWide(target));
            return;
        }
        mergeSkycells(cache, answer.skycells, missing);
        yield put(skycellsMerged(target));
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        const message = `Could not load skycells: ${reason}. ${FAILED_HINT}`;
        yield put(skycellsFailed({ target, message }));
    } finally {
        const wasCancelled: boolean = yield cancelled();
        if (wasCancelled) {
            controller.abort();
            yield put(skycellsCancelled(target));
        }
    }
}
