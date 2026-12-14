import { createLimiter } from './createLimiter';
import type { BuildQueue } from '../../@types/devServer/BuildQueue';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { LevelManifest } from '../../@types/levels/LevelManifest';

/**
 * Runs `build` for at most `limit` coadds at once (each holds ~200 MB while it runs), first
 * come first served. A coadd leaves the queue when its build settles, success or failure, so
 * the next request after a failure builds again.
 */
export function createBuildQueue(
    build: (coadd: CoaddRef, finestLevel: number) => Promise<LevelManifest>,
    limit: number,
): BuildQueue {
    const pending = new Map<string, Promise<LevelManifest>>();
    const limited = createLimiter(limit);
    function run(coadd: CoaddRef, finestLevel: number): Promise<LevelManifest> {
        return limited(() => build(coadd, finestLevel)).finally(() =>
            pending.delete(coadd.fileSetName),
        );
    }
    return {
        ensure(coadd, finestLevel) {
            const known = pending.get(coadd.fileSetName);
            if (known) return known;
            const job = run(coadd, finestLevel);
            pending.set(coadd.fileSetName, job);
            return job;
        },
    };
}
