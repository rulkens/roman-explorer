import type { CoaddRef } from '../levels/CoaddRef';
import type { LevelManifest } from '../levels/LevelManifest';

/**
 * The dev server's queue of float-pyramid builds, one per coadd, each down to the `finestLevel` asked for.
 * At most `limit` builds run at once, the most recently asked first; one waiting longer than
 * QUEUED_BUILD_STALE_MS since its last ask is dropped, its promise rejected.
 * Asking for a coadd already queued or building shares its promise and refreshes its ask; a waiting
 * one also takes the finer of the two levels.
 * A coadd leaves the queue when its build settles, so the next ask after a failure builds again.
 */
export type BuildQueue = {
    ensure(coadd: CoaddRef, finestLevel: number): Promise<LevelManifest>;
};
