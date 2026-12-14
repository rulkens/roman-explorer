import { call, take } from 'redux-saga/effects';
import type { KnownManifests } from '../../../@types/levels/KnownManifests';
import type { MosaicPlan } from '../../../@types/mosaic/MosaicPlan';
import { pendingStripes } from '../../../utils/mosaic/pendingStripes';
import { contextSaga } from '../../@global/sagas/contextSaga';
import { levelManifestArrived } from '../actions';

/**
 * Keeps the sky's hatch on the plan's skycells still waiting on every pair, for the life of the scene that
 * forked it: a skycell unstripes once a manifest of one of its pairs lands. A capped or empty plan clears it.
 */
export function* followStripesSaga(plan: MosaicPlan, known: KnownManifests) {
    const adapter = yield* contextSaga('skyAdapter');
    let stripes = pendingStripes(plan, known.byFileSet);
    yield call(adapter.setStripes, stripes);
    while (stripes.length > 0) {
        yield take(levelManifestArrived.type);
        const pending = pendingStripes(plan, known.byFileSet);
        if (pending.length === stripes.length) continue;
        stripes = pending;
        yield call(adapter.setStripes, stripes);
    }
}
