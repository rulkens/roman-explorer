import { configureStore } from '@reduxjs/toolkit'
import createSagaMiddleware from 'redux-saga'
import indexReducer from './index/indexSlice'

export const sagaMiddleware = createSagaMiddleware()

export const store = configureStore({
  reducer: { index: indexReducer },
  middleware: (getDefault) => getDefault().concat(sagaMiddleware),
})
