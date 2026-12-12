import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { select } from 'redux-saga/effects';
import type { SelectedArea } from '../../../@types/selection/SelectedArea';
import { resolveSelection } from '../../../utils/selection/resolveSelection';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { selectSelectedArea } from '../../@global/selectors/selectSelectedArea';

/** The skycells selected now, resolved against the cache. */
export function* currentSkycellsSaga() {
    const { current, areaStatus }: SelectedArea = yield select(selectSelectedArea);
    const cache = yield* contextSaga('skycellCache');
    const skycells: Skycell[] = resolveSelection(current, cache, areaStatus === 'tooWide');
    return skycells;
}
