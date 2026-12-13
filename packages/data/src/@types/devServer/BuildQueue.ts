import type { CoaddRef } from '../levels/CoaddRef';
import type { LevelManifest } from '../levels/LevelManifest';

/**
 * The dev server's queue of float-pyramid builds, one per coadd.
 * At most `limit` builds run at once.
 * Asking for a coadd already queued or building shares its promise.
 * `inFlight` counts the running builds; `waiting` the ones queued behind them.
 */
export type BuildQueue = {
    ensure(coadd: CoaddRef): Promise<LevelManifest>;
    inFlight(): number;
    waiting(): number;
};
