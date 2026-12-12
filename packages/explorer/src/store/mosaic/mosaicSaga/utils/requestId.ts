import type { LevelRequest } from '../../../../@types/levels/LevelRequest';
import { chunkId } from '../../../../utils/levels/chunkId';

/** A request's key in the stream's run; a chunk's is its `chunkId`, so resident and in-flight keys agree. */
export function requestId(request: LevelRequest): string {
    return request.kind === 'chunk'
        ? chunkId(request.key)
        : `${request.coadd.fileSetName}/${request.kind}`;
}
