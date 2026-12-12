import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';

/** One fetch the stream can make; manifests and edges share one lane, chunks another. */
export type LevelRequest =
    | { kind: 'manifest'; coadd: CoaddRef }
    | { kind: 'edges'; coadd: CoaddRef }
    | { kind: 'chunk'; coadd: CoaddRef; key: ChunkKey };
