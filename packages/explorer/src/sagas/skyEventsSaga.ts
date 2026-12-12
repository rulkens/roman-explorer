import { eventChannel } from 'redux-saga'
import type { EventChannel } from 'redux-saga'
import { put, take } from 'redux-saga/effects'
import type { SkyEvent } from '../@types/sky/SkyEvent'
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder'
import { hoverChanged, skyReady } from '../store/sky/skySlice'

export function* skyEventsSaga() {
  yield take(skyReady.type)
  const adapter = getSkyAdapter()!
  const channel: EventChannel<SkyEvent> = eventChannel((emit) => adapter.subscribe(emit))
  while (true) {
    const event: SkyEvent = yield take(channel)
    if (event.kind === 'hover') yield put(hoverChanged(event.skycell))
  }
}
