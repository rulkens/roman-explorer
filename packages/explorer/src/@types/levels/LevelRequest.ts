import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';

/**
 * One fetch the level stream can make for a coadd: its manifest, its edges file or one chunk.
 * Manifests and edges share one lane, chunks another (`nextRequests`).
 * `requestId` keys it in the run; a chunk's key is its `chunkId`.
 */
export type LevelRequest =
    | { kind: 'manifest'; coadd: CoaddRef }
    | { kind: 'edges'; coadd: CoaddRef }
    | { kind: 'chunk'; coadd: CoaddRef; key: ChunkKey };
