import { all, call, take } from 'redux-saga/effects'
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder'
import { getSkycellIndex } from '../resources/skycellIndex'
import { indexLoaded } from '../store/index/indexSlice'
import { skyReady } from '../store/sky/skySlice'
import { filterCountColor } from '../utils/skycells/filterCountColor'

export function* drawOutlinesSaga() {
  yield all([take(skyReady.type), take(indexLoaded.type)])
  yield call(() => getSkyAdapter()!.drawOutlines(getSkycellIndex()!.list, (cell) => filterCountColor(cell.filters.length)))
}
