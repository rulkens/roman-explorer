import type { LevelRequest } from '../../../../@types/levels/LevelRequest';
import { requestId } from './requestId';
import { CHUNKS_IN_FLIGHT, MANIFESTS_IN_FLIGHT } from './nextRequests.constants';

/**
 * The wanted requests to start now, in `wants` order: manifests and edges share one lane, chunks another.
 * Only in-flight requests that are still wanted hold a slot; the caller aborts the rest.
 */
export function nextRequests(
    wants: LevelRequest[],
    inFlight: ReadonlyMap<string, unknown>,
): LevelRequest[] {
    const laneOf = (request: LevelRequest) => (request.kind === 'chunk' ? 'chunk' : 'meta');
    const room = { meta: MANIFESTS_IN_FLIGHT, chunk: CHUNKS_IN_FLIGHT };
    for (const request of wants) if (inFlight.has(requestId(request))) room[laneOf(request)] -= 1;
    return wants.filter((request) => {
        if (inFlight.has(requestId(request)) || room[laneOf(request)] <= 0) return false;
        room[laneOf(request)] -= 1;
        return true;
    });
}
