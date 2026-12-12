import { call, select, take, takeEvery, takeLatest } from 'redux-saga/effects';
import { getSkyAdapter } from '../resources/skyAdapter/skyAdapterHolder';
import { getSkycellCache } from '../resources/skycellCache';
import { skycellsMerged } from '../store/skycells/skycellsSlice';
import { selectionChanged, selectionCleared } from '../store/selection/selectionSlice';
import { skyReady } from '../store/sky/skySlice';
import type { RootState } from '../@types/store/RootState';
import { filterCountColor } from '../utils/skycells/filterCountColor';
import { resolveSelection } from '../utils/selection/resolveSelection';

function* highlightSelection() {
    const current: RootState['selection']['current'] = yield select(
        (state: RootState) => state.selection.current,
    );
    yield call(() => getSkyAdapter()!.setHighlight(resolveSelection(current, getSkycellCache())));
}

function* redraw() {
    const cells = [...getSkycellCache().byName.values()];
    yield call(() =>
        getSkyAdapter()!.drawOutlines(cells, (cell) => filterCountColor(cell.filters.length)),
    );
    yield call(highlightSelection);
}

/** Draws once the sky is up, then again on every merge; the first draw also covers a merge that beat `skyReady`. */
export function* drawOutlinesSaga() {
    yield take(skyReady.type);
    yield call(redraw);
    yield takeLatest(skycellsMerged.type, redraw);
    yield takeEvery([selectionChanged.type, selectionCleared.type], highlightSelection);
}
