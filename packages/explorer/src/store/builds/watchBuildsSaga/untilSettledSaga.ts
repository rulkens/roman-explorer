import { select, take } from 'redux-saga/effects';
import type { BuildsState } from '../../../@types/store/slices/BuildsState';
import { buildsSettled } from '../../../utils/levels/build/buildsSettled';
import { buildArrived } from '../actions';
import { selectBuilds } from '../selectors';

/** Returns once every one of `watched` has settled in the builds slice. */
export function* untilSettledSaga(watched: string[]) {
    while (true) {
        const builds: BuildsState = yield select(selectBuilds);
        if (buildsSettled(builds, watched)) return;
        yield take(buildArrived.type);
    }
}
