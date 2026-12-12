import { call, cancelled, put } from 'redux-saga/effects';
import type { SkycellsResponse } from '@roman-explorer/api/@types/SkycellsResponse';
import { fetchSkycells } from '../api/fetchSkycells';
import { getSkycellCache, mergeSkycells } from '../resources/skycellCache';
import {
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from '../store/skycells/skycellsSlice';
import { missingRanges } from '../utils/sky/missingRanges';

const FAILED_HINT = 'Start the API with `npm run dev:api` and load it with `npm run seed`.';

/** Fetches the ranges the cache lacks. A tooWide answer records nothing, so zooming in asks again. */
export function* fetchMissingSaga(ranges: [number, number][]) {
    const missing = missingRanges(ranges, getSkycellCache().fetchedRanges);
    if (missing.length === 0) return;
    yield put(skycellsRequested());
    const controller = new AbortController();
    try {
        const answer: SkycellsResponse = yield call(fetchSkycells, missing, controller.signal);
        if ('tooWide' in answer) {
            yield put(skycellsTooWide());
            return;
        }
        mergeSkycells(answer.skycells, missing);
        yield put(skycellsMerged({ count: answer.skycells.length }));
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        yield put(
            skycellsFailed({ message: `Could not load skycells: ${reason}. ${FAILED_HINT}` }),
        );
    } finally {
        const wasCancelled: boolean = yield cancelled();
        if (wasCancelled) controller.abort();
    }
}
