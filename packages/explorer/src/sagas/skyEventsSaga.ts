import { eventChannel } from 'redux-saga';
import type { EventChannel, Task } from 'redux-saga';
import { call, cancel, delay, fork, put, select, take } from 'redux-saga/effects';
import type { Selection } from '../@types/selection/Selection';
import type { SkyEvent } from '../@types/sky/SkyEvent';
import type { RootState } from '../@types/store/RootState';
import { getSkycellCache } from '../resources/skycellCache';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { selectionCleared, selectionChanged } from '../store/selection/selectionSlice';
import { coverageFailed } from '../store/skycells/skycellsSlice';
import { coverageLoaded, hoverChanged, viewMoved, viewSettled } from '../store/sky/skySlice';
import { resolveSelection } from '../utils/selection/resolveSelection';
import { selectionAfterClick } from '../utils/selection/click/selectionAfterClick';
import { polygonCircle } from '../utils/selection/polygonCircle';
import { OUTLINE_MAX_RADIUS_DEG, VIEW_DEBOUNCE_MS } from '../utils/sky/sky.constants';
import { viewCover } from '../utils/sky/viewCover';
import { fetchMissingSaga } from './fetchSkycellsSaga';
import { syncCoverageOpacitySaga } from './coverageOpacitySaga';
import { COVERAGE_HINT, COVERAGE_URL } from './sagas.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

function* fetchViewSaga(center: Vec2, radius: number) {
    yield delay(VIEW_DEBOUNCE_MS);
    yield* fetchMissingSaga(viewCover(center, radius), 'view');
    yield put(viewSettled());
}

function* showCoverageSaga() {
    try {
        yield call(getSkyAdapter()!.showCoverage, COVERAGE_URL);
        yield put(coverageLoaded());
    } catch {
        yield put(coverageFailed(COVERAGE_HINT));
    }
}

function* selectClickedSkycellSaga(name: string, additive: boolean) {
    const { current, tooWide }: { current: Selection; tooWide: boolean } = yield select(
        (state: RootState) => ({
            current: state.selection.current,
            tooWide: state.skycells.area.status === 'tooWide',
        }),
    );
    const areaNames = resolveSelection(current, getSkycellCache(), tooWide).map((c) => c.name);
    const next = selectionAfterClick(current, name, additive, areaNames);
    // Emptying the selection is the one way to `none`: the writer lists name selectionCleared for it.
    yield put(next.kind === 'none' ? selectionCleared() : selectionChanged(next));
}

/** Bridges the adapter's events into the store and the fetch sagas; it starts once the sky is ready. */
export function* skyEventsSaga() {
    const adapter = getSkyAdapter()!;
    yield fork(showCoverageSaga);
    const channel: EventChannel<SkyEvent> = eventChannel((emit) => adapter.subscribe(emit));
    let pendingView: Task | null = null;
    let pendingArea: Task | null = null;
    while (true) {
        const event: SkyEvent = yield take(channel);
        if (event.kind === 'view') {
            yield call(syncCoverageOpacitySaga);
            if (pendingView) yield cancel(pendingView);
            // Dispatch on the edge only: a pan is dozens of view events, and every selector re-runs on each dispatch.
            const settled: boolean = yield select((state: RootState) => state.sky.viewSettled);
            if (event.radius <= OUTLINE_MAX_RADIUS_DEG) {
                if (settled) yield put(viewMoved());
                pendingView = (yield fork(fetchViewSaga, event.center, event.radius)) as Task;
            } else {
                pendingView = null;
                if (!settled) yield put(viewSettled());
            }
        } else if (event.kind === 'hover') yield put(hoverChanged(event.skycell));
        else if (event.kind === 'area') {
            yield put(selectionChanged({ kind: 'area', polygon: event.polygon }));
            if (pendingArea) yield cancel(pendingArea);
            const circle = polygonCircle(event.polygon);
            pendingArea = circle
                ? ((yield fork(
                      fetchMissingSaga,
                      viewCover(circle.centre, circle.radius),
                      'area',
                  )) as Task)
                : null;
        } else if (event.skycell) {
            // A box fetch still in flight belongs to a selection this click replaces.
            if (pendingArea) yield cancel(pendingArea);
            pendingArea = null;
            yield call(selectClickedSkycellSaga, event.skycell, event.additive);
        }
    }
}
