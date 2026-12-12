import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { call, put } from 'redux-saga/effects';
import { mergeSkycells } from '../resources/skycellCache';
import { skycellsFailed, skycellsMerged } from '../store/skycells/skycellsSlice';

const INDEX_URL = '/data/skycells.json';
const MISSING_HINT = 'Run `npm run build-index` to generate it.';

async function fetchSkycells(): Promise<Skycell[]> {
    const response = await fetch(INDEX_URL);
    if (!response.ok) throw new Error(`${INDEX_URL} returned ${response.status}. ${MISSING_HINT}`);
    return response.json();
}

export function* loadIndexSaga() {
    try {
        const list: Skycell[] = yield call(fetchSkycells);
        mergeSkycells(list, []);
        yield put(skycellsMerged({ count: list.length }));
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        yield put(
            skycellsFailed({
                message: `Could not load the skycell index: ${reason} ${MISSING_HINT}`,
            }),
        );
    }
}
