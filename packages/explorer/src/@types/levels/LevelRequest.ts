import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';

/**
 * One fetch the level stream can make for a coadd: its manifest, its edges file or one chunk.
 * Requests of coadds waiting on a build, other manifests and edges, and chunks each have a lane (`nextRequests`).
 * `requestId` keys it in the run; a chunk's key is its `chunkId`.
 */
export type LevelRequest =
    | { kind: 'manifest'; coadd: CoaddRef }
    | { kind: 'edges'; coadd: CoaddRef }
    | { kind: 'chunk'; coadd: CoaddRef; key: ChunkKey };
