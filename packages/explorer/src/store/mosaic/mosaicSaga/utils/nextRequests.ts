import { BUILD_LIMIT } from '@roman-explorer/data/devServer/levels.constants';
import type { LevelRequest } from '../../../../@types/levels/LevelRequest';
import { requestId } from './requestId';
import { CHUNKS_IN_FLIGHT, MANIFESTS_IN_FLIGHT } from './nextRequests.constants';

/**
 * The wanted requests to start now, in `wants` order, in three lanes: manifests of coadds in `toBuild`, other
 * manifests and edges, and chunks. The build lane is BUILD_LIMIT wide, so cold builds waiting out their 202s
 * neither starve the cached manifests nor leave a server build slot idle. Only in-flight requests that are
 * still wanted hold a slot; the caller aborts the rest.
 */
export function nextRequests(
    wants: LevelRequest[],
    inFlight: ReadonlyMap<string, unknown>,
    toBuild: ReadonlySet<string>,
): LevelRequest[] {
    const laneOf = (request: LevelRequest) =>
        request.kind === 'chunk'
            ? 'chunk'
            : request.kind === 'manifest' && toBuild.has(request.coadd.fileSetName)
              ? 'build'
              : 'meta';
    const room = { meta: MANIFESTS_IN_FLIGHT, build: BUILD_LIMIT, chunk: CHUNKS_IN_FLIGHT };
    for (const request of wants) if (inFlight.has(requestId(request))) room[laneOf(request)] -= 1;
    return wants.filter((request) => {
        if (inFlight.has(requestId(request)) || room[laneOf(request)] <= 0) return false;
        room[laneOf(request)] -= 1;
        return true;
    });
}
