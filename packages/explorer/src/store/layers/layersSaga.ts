import { call, select, takeEvery } from 'redux-saga/effects';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { LayerId } from '../../@types/layers/LayerId';
import type { LayersState } from '../../@types/store/LayersState';
import { layerToggled } from './actions';
import { LAYERS } from './layers.constants';
import { selectLayers, selectLayerVisible } from './selectors';
import { contextSaga } from '../@global/sagas/contextSaga';

function* applyLayerSaga(id: LayerId) {
    const visible: boolean = yield select(selectLayerVisible, id);
    const adapter = yield* contextSaga('skyAdapter');
    yield call(adapter.setLayerVisible, id, visible);
}

/** The store owns which layers show; this pushes it to the sky: all once at start, then each toggle. */
export function* layersSaga() {
    const layers: LayersState = yield select(selectLayers);
    const adapter = yield* contextSaga('skyAdapter');
    for (const { id } of LAYERS) yield call(adapter.setLayerVisible, id, layers[id]);
    yield takeEvery(layerToggled.type, function* (action: PayloadAction<LayerId>) {
        yield call(applyLayerSaga, action.payload);
    });
}
