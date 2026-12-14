import type { CoaddRef } from '../CoaddRef';
import type { LevelManifest } from '../LevelManifest';

/**
 * One coadd in the dev server's build queue, from its first ask until its build settles or it is dropped.
 * `askedAt` is its last ask in ms since the epoch: every 202 poll refreshes it, so a build nobody polls goes stale.
 * `finestLevel` may still drop to a finer ask while it waits, and is fixed once `started`.
 * Every asker shares `promise`; `resolve` and `reject` settle it.
 */
export type QueuedBuild = {
    coadd: CoaddRef;
    finestLevel: number;
    askedAt: number;
    started: boolean;
    promise: Promise<LevelManifest>;
    resolve: (manifest: LevelManifest) => void;
    reject: (error: unknown) => void;
};
