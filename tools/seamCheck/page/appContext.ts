import { getContext } from 'redux-saga/effects';
import type { SagaContext } from '../../../packages/explorer/src/@types/store/SagaContext';
import { sagaMiddleware } from '../../../packages/explorer/src/store/store';

/** A service from the running app's saga context (the adapter, the overlay, the level source): the check
 * reads the overlay's exact view through the same host the overlay draws from. */
export function appContext<K extends keyof SagaContext>(key: K): SagaContext[K] {
    const task = sagaMiddleware.run(function* () {
        return yield getContext(key);
    });
    return task.result() as SagaContext[K];
}
