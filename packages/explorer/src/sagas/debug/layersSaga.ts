import { call, select, takeEvery } from 'redux-saga/effects';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { LayerId } from '../../@types/layers/LayerId';
import type { LayersState } from '../../@types/layers/LayersState';
import type { RootState } from '../../@types/store/RootState';
import { getSkyAdapter } from '../../resources/skyAdapter/skyAdapterHolder';
import { layerToggled } from '../../store/layers/layersSlice';
import { LAYERS } from '../../store/layers/layers.constants';

function* applyLayerSaga(id: LayerId) {
    const visible: boolean = yield select((state: RootState) => state.layers[id]);
    yield call(getSkyAdapter()!.setLayerVisible, id, visible);
}

/** The store owns which layers show; this pushes it to the sky: all once at start, then each toggle. */
export function* layersSaga() {
    const layers: LayersState = yield select((state: RootState) => state.layers);
    for (const { id } of LAYERS) yield call(getSkyAdapter()!.setLayerVisible, id, layers[id]);
    yield takeEvery(layerToggled.type, function* (action: PayloadAction<LayerId>) {
        yield call(applyLayerSaga, action.payload);
    });
}
