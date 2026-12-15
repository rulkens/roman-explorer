import { BUILD_LIMIT } from '@roman-explorer/data/devServer/levels.constants';
import type { LevelRequest } from '../../../../@types/levels/LevelRequest';
import { requestId } from './requestId';
import { CHUNKS_IN_FLIGHT, MANIFESTS_IN_FLIGHT } from './nextRequests.constants';

/**
 * The wanted requests to start now, in `wants` order, in three lanes: requests of `waiting` coadds (waiting
 * on a build), other manifests and edges, and chunks. The build lane holds one request per coadd, for at
 * most BUILD_LIMIT coadds: a cold build waiting out its 202s polls once, starves neither other lane, and
 * leaves no server build slot idle. Only in-flight requests that are still wanted hold a slot; the caller
 * aborts the rest.
 */
export function nextRequests(
    wants: LevelRequest[],
    inFlight: ReadonlyMap<string, unknown>,
    waiting: ReadonlySet<string>,
): LevelRequest[] {
    const laneOf = (request: LevelRequest) =>
        waiting.has(request.coadd.fileSetName)
            ? 'build'
            : request.kind === 'chunk'
              ? 'chunk'
              : 'meta';
    const room = { meta: MANIFESTS_IN_FLIGHT, chunk: CHUNKS_IN_FLIGHT };
    const polled = new Set<string>();
    const fits = (request: LevelRequest) => {
        const lane = laneOf(request);
        if (lane !== 'build') return room[lane] > 0;
        return !polled.has(request.coadd.fileSetName) && polled.size < BUILD_LIMIT;
    };
    const hold = (request: LevelRequest) => {
        const lane = laneOf(request);
        if (lane === 'build') polled.add(request.coadd.fileSetName);
        else room[lane] -= 1;
    };
    for (const request of wants) if (inFlight.has(requestId(request))) hold(request);
    return wants.filter((request) => {
        if (inFlight.has(requestId(request)) || !fits(request)) return false;
        hold(request);
        return true;
    });
}
