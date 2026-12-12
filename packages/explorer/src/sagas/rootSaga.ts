import { fork, takeLatest } from 'redux-saga/effects'
import { indexRequested } from '../store/index/indexSlice'
import { areaSelectSaga } from './areaSelectSaga'
import { drawOutlinesSaga } from './drawOutlinesSaga'
import { loadIndexSaga } from './loadIndexSaga'
import { skyEventsSaga } from './skyEventsSaga'

export function* rootSaga() {
  yield takeLatest(indexRequested.type, loadIndexSaga)
  yield fork(skyEventsSaga)
  yield fork(drawOutlinesSaga)
  yield fork(areaSelectSaga)
}
