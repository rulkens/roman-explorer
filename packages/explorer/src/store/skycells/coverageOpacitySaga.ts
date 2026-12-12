import { call, select, takeEvery } from 'redux-saga/effects';
import { coverageOpacity } from '../../utils/sky/coverageOpacity';
import { COVERAGE_OPACITY_WRITERS } from './coverageOpacitySaga.constants';
import { selectViewStatus } from './selectors';
import { contextSaga } from '../@global/sagas/contextSaga';

/** Also called on every view event: the fade follows the zoom. */
export function* syncCoverageOpacitySaga() {
    const viewStatus: string = yield select(selectViewStatus);
    const adapter = yield* contextSaga('skyAdapter');
    yield call(
        adapter.setCoverageOpacity,
        coverageOpacity(adapter.getView().radius, viewStatus === 'ready'),
    );
}

export function* coverageOpacitySaga() {
    yield takeEvery(COVERAGE_OPACITY_WRITERS, syncCoverageOpacitySaga);
}
