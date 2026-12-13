import type { BuildQueue } from '../../@types/devServer/BuildQueue';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { LevelManifest } from '../../@types/levels/LevelManifest';

/**
 * Runs `build` for at most `limit` coadds at once (each holds ~200 MB while it runs), first
 * come first served. A coadd leaves the queue when its build settles, success or failure, so
 * the next request after a failure builds again.
 */
export function createBuildQueue(
    build: (coadd: CoaddRef) => Promise<LevelManifest>,
    limit: number,
): BuildQueue {
    const pending = new Map<string, Promise<LevelManifest>>();
    const queued: (() => void)[] = [];
    let running = 0;
    // A finished build hands its slot straight to the next in line, so `running` stays put.
    const acquire = () =>
        running < limit
            ? (running++, Promise.resolve())
            : new Promise<void>((go) => queued.push(go));
    const release = () => {
        const next = queued.shift();
        if (next) next();
        else running--;
    };
    async function run(coadd: CoaddRef): Promise<LevelManifest> {
        await acquire();
        try {
            return await build(coadd);
        } finally {
            release();
            pending.delete(coadd.fileSetName);
        }
    }
    return {
        ensure(coadd) {
            const known = pending.get(coadd.fileSetName);
            if (known) return known;
            const job = run(coadd);
            pending.set(coadd.fileSetName, job);
            return job;
        },
        inFlight: () => running,
        waiting: () => queued.length,
    };
}
