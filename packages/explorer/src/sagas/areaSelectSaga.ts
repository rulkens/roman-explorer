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
    yield call(() =>
        armed ? getSkyAdapter()!.beginAreaSelect() : getSkyAdapter()!.endAreaSelect(),
    );
}

export function* areaSelectSaga() {
    yield takeEvery(AREA_TOOL_WRITERS, syncAreaTool);
}
