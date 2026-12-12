import { select } from 'redux-saga/effects';
import type { RgbOverride } from '../../../@types/color/RgbOverride';
import type { SelectedArea } from '../../../@types/selection/SelectedArea';
import { resolveRgb } from '../../../utils/color/resolveRgb';
import { planMosaic } from '../../../utils/mosaic/planMosaic';
import { coverageByFilter } from '../../../utils/selection/coverageByFilter';
import { resolveSelection } from '../../../utils/selection/resolveSelection';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectSelectedArea } from '../../@global/selectors/selectSelectedArea';
import { selectOverride } from '../../color/selectors';

/** The plan for what is selected now: its skycells, resolved against the cache, in the channels picked. */
export function* currentPlanSaga() {
    const { current, areaStatus }: SelectedArea = yield select(selectSelectedArea);
    const override: RgbOverride = yield select(selectOverride);
    const cache = yield* contextSaga('skycellCache');
    const skycells = resolveSelection(current, cache, areaStatus === 'tooWide');
    return planMosaic(skycells, resolveRgb(coverageByFilter(skycells), override));
}
