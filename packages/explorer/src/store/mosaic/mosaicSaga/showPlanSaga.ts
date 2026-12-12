import { call, put } from 'redux-saga/effects';
import type { MosaicPlan } from '../../../@types/mosaic/MosaicPlan';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { mosaicCapped, mosaicCleared } from '../actions';
import { buildMosaicSaga } from './buildMosaicSaga';

/** Puts a plan on the sky and returns how many tiles failed; a capped or empty plan clears the mosaic. */
export function* showPlanSaga(plan: MosaicPlan) {
    if (plan.status === 'capped' || plan.tiles.length === 0) {
        const adapter = yield* contextSaga('skyAdapter');
        yield call(adapter.clearMosaic);
        yield put(plan.status === 'capped' ? mosaicCapped() : mosaicCleared());
        return 0;
    }
    return (yield call(buildMosaicSaga, plan)) as number;
}
