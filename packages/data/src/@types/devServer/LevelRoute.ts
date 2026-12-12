import type { ChunkKey } from '../levels/ChunkKey';
import type { CoaddRef } from '../levels/CoaddRef';

/** A `/levels/...` request that passed every pattern, so its segments are safe as paths and URLs. */
export type LevelRoute =
    | { kind: 'manifest'; coadd: CoaddRef }
    | { kind: 'chunk'; coadd: CoaddRef; key: ChunkKey }
    | { kind: 'edges'; coadd: CoaddRef };
