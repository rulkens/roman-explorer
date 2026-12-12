import { getContext } from 'redux-saga/effects';
import type { SagaContext } from '../../../@types/store/SagaContext';

/** A service from the saga context, typed by its key: `const adapter = yield* contextSaga('skyAdapter')`. */
export function* contextSaga<K extends keyof SagaContext>(key: K) {
    return (yield getContext(key)) as SagaContext[K];
}
