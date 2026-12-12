import { mixColors } from '../../../utils/color/mixColors';
import { planMosaic } from '../../../utils/mosaic/planMosaic';
import { currentMixSaga } from './currentMixSaga';
import { currentSkycellsSaga } from './currentSkycellsSaga';

/** The plan for what is selected now: its skycells, resolved against the cache, in the mix it shows. */
export function* currentPlanSaga() {
    const skycells = yield* currentSkycellsSaga();
    const mix = yield* currentMixSaga();
    return planMosaic(skycells, mixColors(mix));
}
