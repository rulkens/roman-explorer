import { configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import skycellsReducer from './skycells/skycellsSlice';
import selectionReducer from './selection/selectionSlice';
import skyReducer from './sky/skySlice';

export const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
    reducer: { skycells: skycellsReducer, sky: skyReducer, selection: selectionReducer },
    middleware: (getDefault) => getDefault().concat(sagaMiddleware),
});
