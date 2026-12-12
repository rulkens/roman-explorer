import { call, select, takeEvery } from 'redux-saga/effects';
import type { RootState } from '../@types/store/RootState';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import {
    selectionChanged,
    selectionCleared,
    selectToolToggled,
} from '../store/selection/selectionSlice';

export const AREA_TOOL_WRITERS = [
    selectToolToggled.type,
    selectionChanged.type,
    selectionCleared.type,
];

function* syncAreaTool() {
    const armed: boolean = yield select((state: RootState) => state.selection.armed);
    const adapter = getSkyAdapter()!;
    yield call(armed ? adapter.beginAreaSelect : adapter.endAreaSelect);
}

/** Starts after `skyReady`, so it first applies a tool state set before the sky was up. */
export function* areaSelectSaga() {
    yield call(syncAreaTool);
    yield takeEvery(AREA_TOOL_WRITERS, syncAreaTool);
}
