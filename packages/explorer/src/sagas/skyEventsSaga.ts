import { eventChannel } from 'redux-saga';
import type { EventChannel, Task } from 'redux-saga';
import { cancel, delay, fork, put, take } from 'redux-saga/effects';
import type { SkyEvent } from '../@types/sky/SkyEvent';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { selectionChanged } from '../store/selection/selectionSlice';
import { hoverChanged, skyReady } from '../store/sky/skySlice';
import { polygonCircle } from '../utils/selection/polygonCircle';
import { OUTLINE_MAX_RADIUS_DEG, VIEW_DEBOUNCE_MS } from '../utils/sky/sky.constants';
import { viewCover } from '../utils/sky/viewCover';
import { fetchMissingSaga } from './fetchSkycellsSaga';

const COVERAGE_URL = '/data/coverage.moc.json';

function* fetchViewSaga(center: [number, number], radius: number) {
    yield delay(VIEW_DEBOUNCE_MS);
    yield* fetchMissingSaga(viewCover(center, radius));
}

export function* skyEventsSaga() {
    yield take(skyReady.type);
    const adapter = getSkyAdapter()!;
    adapter.showCoverage(COVERAGE_URL);
    const channel: EventChannel<SkyEvent> = eventChannel((emit) => adapter.subscribe(emit));
    let pendingView: Task | null = null;
    while (true) {
        const event: SkyEvent = yield take(channel);
        if (event.kind === 'view') {
            if (pendingView) yield cancel(pendingView);
            pendingView =
                event.radius <= OUTLINE_MAX_RADIUS_DEG
                    ? ((yield fork(fetchViewSaga, event.center, event.radius)) as Task)
                    : null;
        } else if (event.kind === 'hover') yield put(hoverChanged(event.skycell));
        else if (event.kind === 'area') {
            yield put(selectionChanged({ kind: 'area', polygon: event.polygon }));
            const circle = polygonCircle(event.polygon);
            if (circle) yield fork(fetchMissingSaga, viewCover(circle.centre, circle.radius));
        } else if (event.skycell)
            yield put(selectionChanged({ kind: 'skycell', name: event.skycell }));
    }
}
