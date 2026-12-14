import type { ChunkKey } from '../levels/ChunkKey';
import type { CoaddRef } from '../levels/CoaddRef';

/**
 * A parsed `/levels/<program>/<fileSetName>/…` request: a manifest, one chunk, its mask
 * (`<level>/<cx>_<cy>.mask`) or the edges file;
 * or `/levels/progress`, the build progress stream, whose coadds come in the query.
 * It passed every pattern, so its segments are safe as paths and URLs.
 * A chunk's or mask's key lies inside its level's chunk grid.
 */
export type LevelRoute =
    | { kind: 'manifest'; coadd: CoaddRef }
    | { kind: 'chunk'; coadd: CoaddRef; key: ChunkKey }
    | { kind: 'mask'; coadd: CoaddRef; key: ChunkKey }
    | { kind: 'edges'; coadd: CoaddRef }
    | { kind: 'progress' };
