import { all, call, select, take, takeEvery } from 'redux-saga/effects'
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder'
import { getSkycellIndex } from '../resources/skycellIndex'
import { indexLoaded } from '../store/index/indexSlice'
import { selectionChanged, selectionCleared } from '../store/selection/selectionSlice'
import { skyReady } from '../store/sky/skySlice'
import type { RootState } from '../@types/store/RootState'
import { filterCountColor } from '../utils/skycells/filterCountColor'
import { resolveSelection } from '../utils/selection/resolveSelection'

function* highlightSelection() {
  const current: RootState['selection']['current'] = yield select((state: RootState) => state.selection.current)
  yield call(() => getSkyAdapter()!.setHighlight(resolveSelection(current, getSkycellIndex())))
}

export function* drawOutlinesSaga() {
  yield all([take(skyReady.type), take(indexLoaded.type)])
  yield call(() => getSkyAdapter()!.drawOutlines(getSkycellIndex()!.list, (cell) => filterCountColor(cell.filters.length)))
  yield call(highlightSelection)
  yield takeEvery([selectionChanged.type, selectionCleared.type], highlightSelection)
}
