import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { skycellsSlice } from './skycells/skycellsSlice';
import { selectionSlice } from './selection/selectionSlice';
import { searchSlice } from './search/searchSlice';
import { colorSlice } from './color/colorSlice';
import { mosaicSlice } from './mosaic/mosaicSlice';
import { skySlice } from './sky/skySlice';
import { layersSlice } from './layers/layersSlice';
import { debugSlice } from './debug/debugSlice';

export const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
    reducer: {
        skycells: skycellsSlice.reducer,
        sky: skySlice.reducer,
        selection: selectionSlice.reducer,
        search: searchSlice.reducer,
        color: colorSlice.reducer,
        mosaic: mosaicSlice.reducer,
        layers: layersSlice.reducer,
        debug: debugSlice.reducer,
    },
    middleware: (getDefault) => getDefault().concat(sagaMiddleware),
});
