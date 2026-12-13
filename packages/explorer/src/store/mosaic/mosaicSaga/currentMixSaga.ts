import { select } from 'redux-saga/effects';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { mixFor } from '../../../utils/color/mixFor';
import { coverageByFilter } from '../../../utils/selection/coverageByFilter';
import { selectMix } from '../../processingRecipe/selectors/selectMix';
import { currentSkycellsSaga } from './currentSkycellsSaga';

/** The mix the selected area shows: the processing recipe's less the filters the area lacks, or the area's default. */
export function* currentMixSaga() {
    const skycells = yield* currentSkycellsSaga();
    const mix: MixLayer[] | null = yield select(selectMix);
    return mixFor(coverageByFilter(skycells), mix);
}
