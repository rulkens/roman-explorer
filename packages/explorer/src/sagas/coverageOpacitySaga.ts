import { call, select, takeEvery } from 'redux-saga/effects';
import type { RootState } from '../@types/store/RootState';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { coverageOpacity } from '../utils/sky/coverageOpacity';
import { COVERAGE_OPACITY_WRITERS } from './sagas.constants';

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
