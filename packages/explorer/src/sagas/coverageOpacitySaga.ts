import { call, select, takeEvery } from 'redux-saga/effects';
import type { RootState } from '../@types/store/RootState';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import {
    skycellsCached,
    skycellsCancelled,
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from '../store/skycells/skycellsSlice';
import { coverageOpacity } from '../utils/sky/coverageOpacity';

/** What the coverage fade is computed from besides the view: the view fetch's status. */
export const COVERAGE_OPACITY_WRITERS = [
    skycellsRequested.type,
    skycellsCached.type,
    skycellsMerged.type,
    skycellsTooWide.type,
    skycellsFailed.type,
    skycellsCancelled.type,
];

/** Also called on every view event: the fade follows the zoom. */
export function* syncCoverageOpacitySaga() {
    const viewStatus: string = yield select((state: RootState) => state.skycells.view.status);
    const adapter = getSkyAdapter()!;
    yield call(
        adapter.setCoverageOpacity,
        coverageOpacity(adapter.getView().radius, viewStatus === 'ready'),
    );
}

export function* coverageOpacitySaga() {
    yield takeEvery(COVERAGE_OPACITY_WRITERS, syncCoverageOpacitySaga);
}
