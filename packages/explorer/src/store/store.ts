import { configureStore } from '@reduxjs/toolkit'
import createSagaMiddleware from 'redux-saga'
import indexReducer from './index/indexSlice'
import selectionReducer from './selection/selectionSlice'
import skyReducer from './sky/skySlice'

export const sagaMiddleware = createSagaMiddleware()

export const store = configureStore({
  reducer: { index: indexReducer, sky: skyReducer, selection: selectionReducer },
  middleware: (getDefault) => getDefault().concat(sagaMiddleware),
})
