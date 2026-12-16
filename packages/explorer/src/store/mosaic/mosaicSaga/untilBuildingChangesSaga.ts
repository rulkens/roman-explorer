import { select, take } from 'redux-saga/effects';
import { buildArrived } from '../../builds/actions';
import { selectBuildingCoadds } from '../../builds/selectors';

/** Returns true once the coadds the dev server is building differ from `building`. */
export function* untilBuildingChangesSaga(building: readonly string[]) {
    while (true) {
        yield take(buildArrived.type);
        const next: string[] = yield select(selectBuildingCoadds);
        if (next.join() !== building.join()) return true;
    }
}
