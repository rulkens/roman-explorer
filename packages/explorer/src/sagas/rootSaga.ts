import { takeLatest } from 'redux-saga/effects'
import { indexRequested } from '../store/index/indexSlice'
import { loadIndexSaga } from './loadIndexSaga'

export function* rootSaga() {
  yield takeLatest(indexRequested.type, loadIndexSaga)
}
