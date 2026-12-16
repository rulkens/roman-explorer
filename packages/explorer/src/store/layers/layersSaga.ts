import { call, select, takeEvery } from 'redux-saga/effects';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { LayerId } from '../../@types/layers/LayerId';
import type { LayersState } from '../../@types/store/slices/LayersState';
import { layerToggled, mosaicOpacityChanged } from './actions';
import { LAYERS } from './layers.constants';
import { selectLayersVisible, selectLayerVisible, selectMosaicOpacity } from './selectors';
import { contextSaga } from '../@global/sagas/contextSaga';

function* applyLayerSaga(id: LayerId) {
    const visible: boolean = yield select(selectLayerVisible, id);
    const adapter = yield* contextSaga('skyAdapter');
    yield call(adapter.setLayerVisible, id, visible);
}

// Read per call: a lost device takes the overlay out of the context.
function* applyMosaicOpacitySaga() {
    const opacity: number = yield select(selectMosaicOpacity);
    const overlay = yield* contextSaga('mosaicOverlay');
    if (overlay) yield call(overlay.setOpacity, opacity);
}

/** The store owns which layers show and how opaque the mosaic is; this pushes both to the sky: all once at start, then each change. */
export function* layersSaga() {
    const visible: LayersState['visible'] = yield select(selectLayersVisible);
    const adapter = yield* contextSaga('skyAdapter');
    for (const { id } of LAYERS) yield call(adapter.setLayerVisible, id, visible[id]);
    yield call(applyMosaicOpacitySaga);
    yield takeEvery(layerToggled.type, function* (action: PayloadAction<LayerId>) {
        yield call(applyLayerSaga, action.payload);
    });
    yield takeEvery(mosaicOpacityChanged.type, applyMosaicOpacitySaga);
}
