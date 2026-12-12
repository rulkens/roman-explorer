import type { CoaddRef } from '../levels/CoaddRef';
import type { LevelManifest } from '../levels/LevelManifest';

/** At most `limit` builds at once; asking for a coadd already queued or building shares its promise. */
export type BuildQueue = {
    ensure(coadd: CoaddRef): Promise<LevelManifest>;
    inFlight(): number;
    waiting(): number;
};
