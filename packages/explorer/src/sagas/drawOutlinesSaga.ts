import type { PayloadAction } from '@reduxjs/toolkit';
import { call, select, takeEvery } from 'redux-saga/effects';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { getSkycellCache } from '../resources/skycellCache';
import { hoverChanged } from '../store/sky/skySlice';
import type { RootState } from '../@types/store/RootState';
import { cellsInView } from '../utils/sky/cellsInView';
import { OUTLINE_MAX_RADIUS_DEG } from '../utils/sky/sky.constants';
import { filterCountColor } from '../utils/skycells/filterCountColor';
import { resolveSelection } from '../utils/selection/resolveSelection';
import { HIGHLIGHT_WRITERS, OUTLINE_WRITERS } from './sagas.constants';

function* highlightSelectionSaga() {
    const {
        current,
        areaStatus,
    }: { current: RootState['selection']['current']; areaStatus: string } = yield select(
        (state: RootState) => ({
            current: state.selection.current,
            areaStatus: state.skycells.area.status,
        }),
    );
    const cells = resolveSelection(current, getSkycellCache(), areaStatus === 'tooWide');
    yield call(getSkyAdapter()!.setHighlight, cells);
}

/** Outlines hiding clears the hovered name, so the paint clears with it. */
function* paintHoverSaga(action: PayloadAction<string | null>) {
    const cell = action.payload ? getSkycellCache().byName.get(action.payload) : undefined;
    yield call(getSkyAdapter()!.setHover, cell ?? null);
}

/**
 * Only cached skycells inside the view are drawn and hit-tested, so browsing cannot grow the polygon count.
 * Zoomed out the outlines are hidden, so nothing is drawn; zooming in settles at radius <= max and draws.
 */
function* redrawSaga() {
    const adapter = getSkyAdapter()!;
    const { center, radius } = adapter.getView();
    if (radius > OUTLINE_MAX_RADIUS_DEG) return;
    const cells = cellsInView([...getSkycellCache().byName.values()], center, radius);
    yield call(adapter.drawOutlines, cells, (cell) => filterCountColor(cell.filters.length));
}

export function* drawOutlinesSaga() {
    yield call(redrawSaga);
    yield takeEvery(OUTLINE_WRITERS, redrawSaga);
    yield takeEvery(HIGHLIGHT_WRITERS, highlightSelectionSaga);
    yield takeEvery(hoverChanged.type, paintHoverSaga);
}
