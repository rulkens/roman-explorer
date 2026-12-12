import { select } from 'redux-saga/effects';
import type { Rgb } from '../../../@types/color/Rgb';
import type { SelectedArea } from '../../../@types/selection/SelectedArea';
import { chromaticColors } from '../../../utils/color/chromaticColors';
import { selectedFromRgb } from '../../../utils/color/selectedFromRgb';
import { planMosaic } from '../../../utils/mosaic/planMosaic';
import { coverageByFilter } from '../../../utils/selection/coverageByFilter';
import { resolveSelection } from '../../../utils/selection/resolveSelection';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectSelectedArea } from '../../@global/selectors/selectSelectedArea';
import { selectResolvedRgb } from '../../color/selectors';

/** The plan for what is selected now: its skycells, resolved against the cache, in the filters picked. */
export function* currentPlanSaga() {
    const { current, areaStatus }: SelectedArea = yield select(selectSelectedArea);
    const cache = yield* contextSaga('skycellCache');
    const skycells = resolveSelection(current, cache, areaStatus === 'tooWide');
    const rgb: Rgb = yield select(selectResolvedRgb, coverageByFilter(skycells));
    // Interim: the mix is read off the RGB triple until the colour slice holds it.
    return planMosaic(skycells, chromaticColors(selectedFromRgb(rgb)));
}
