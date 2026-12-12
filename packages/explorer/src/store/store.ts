import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import skycellsReducer from './skycells/skycellsSlice';
import selectionReducer from './selection/selectionSlice';
import searchReducer from './search/searchSlice';
import colorReducer from './color/colorSlice';
import mosaicReducer from './mosaic/mosaicSlice';
import skyReducer from './sky/skySlice';
import layersReducer from './layers/layersSlice';
import debugReducer from './debug/debugSlice';

export const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
    reducer: {
        skycells: skycellsReducer,
        sky: skyReducer,
        selection: selectionReducer,
        search: searchReducer,
        color: colorReducer,
        mosaic: mosaicReducer,
        layers: layersReducer,
        debug: debugReducer,
    },
    middleware: (getDefault) => getDefault().concat(sagaMiddleware),
});
