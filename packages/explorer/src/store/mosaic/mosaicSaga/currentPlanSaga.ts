import { select } from 'redux-saga/effects';
import type { MixLayer } from '../../../@types/color/MixLayer';
import type { SelectedArea } from '../../../@types/selection/SelectedArea';
import { mixColors } from '../../../utils/color/mixColors';
import { mixFor } from '../../../utils/color/mixFor';
import { planMosaic } from '../../../utils/mosaic/planMosaic';
import { coverageByFilter } from '../../../utils/selection/coverageByFilter';
import { resolveSelection } from '../../../utils/selection/resolveSelection';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectSelectedArea } from '../../@global/selectors/selectSelectedArea';
import { selectMix } from '../../color/selectors';

/** The plan for what is selected now: its skycells, resolved against the cache, in the mix it shows. */
export function* currentPlanSaga() {
    const { current, areaStatus }: SelectedArea = yield select(selectSelectedArea);
    const cache = yield* contextSaga('skycellCache');
    const skycells = resolveSelection(current, cache, areaStatus === 'tooWide');
    const mix: MixLayer[] | null = yield select(selectMix);
    return planMosaic(skycells, mixColors(mixFor(coverageByFilter(skycells), mix)));
}
