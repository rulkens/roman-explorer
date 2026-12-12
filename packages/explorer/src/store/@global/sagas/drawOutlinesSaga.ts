import type { PayloadAction } from '@reduxjs/toolkit';
import { call, select, takeEvery } from 'redux-saga/effects';
import { hoverChanged } from '../../sky/actions';
import { cellsInView } from '../../../utils/sky/cellsInView';
import { OUTLINE_MAX_RADIUS_DEG } from '../../../utils/sky/sky.constants';
import { filterCountColor } from '../../../utils/skycells/filterCountColor';
import { resolveSelection } from '../../../utils/selection/resolveSelection';
import { HIGHLIGHT_WRITERS, OUTLINE_WRITERS } from './sagas.constants';
import type { SelectedArea } from '../../../@types/selection/SelectedArea';
import { selectSelectedArea } from '../selectors/selectSelectedArea';
import { contextSaga } from './contextSaga';

function* highlightSelectionSaga() {
    const { current, areaStatus }: SelectedArea = yield select(selectSelectedArea);
    const cache = yield* contextSaga('skycellCache');
    const adapter = yield* contextSaga('skyAdapter');
    const cells = resolveSelection(current, cache, areaStatus === 'tooWide');
    yield call(adapter.setHighlight, cells);
}

/** Outlines hiding clears the hovered name, so the paint clears with it. */
function* paintHoverSaga(action: PayloadAction<string | null>) {
    const cache = yield* contextSaga('skycellCache');
    const adapter = yield* contextSaga('skyAdapter');
    const cell = action.payload ? cache.byName.get(action.payload) : undefined;
    yield call(adapter.setHover, cell ?? null);
}

/**
 * Only cached skycells inside the view are drawn and hit-tested, so browsing cannot grow the polygon count.
 * Zoomed out the outlines are hidden, so nothing is drawn; zooming in settles at radius <= max and draws.
 */
function* redrawSaga() {
    const adapter = yield* contextSaga('skyAdapter');
    const cache = yield* contextSaga('skycellCache');
    const { center, radius } = adapter.getView();
    if (radius > OUTLINE_MAX_RADIUS_DEG) return;
    const cells = cellsInView([...cache.byName.values()], center, radius);
    yield call(adapter.drawOutlines, cells, (cell) => filterCountColor(cell.filters.length));
}

export function* drawOutlinesSaga() {
    yield call(redrawSaga);
    yield takeEvery(OUTLINE_WRITERS, redrawSaga);
    yield takeEvery(HIGHLIGHT_WRITERS, highlightSelectionSaga);
    yield takeEvery(hoverChanged.type, paintHoverSaga);
}
