import type { BuildQueue } from '../../@types/devServer/BuildQueue';
import type { QueuedBuild } from '../../@types/levels/build/QueuedBuild';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { LevelManifest } from '../../@types/levels/LevelManifest';
import { QUEUED_BUILD_STALE_MS } from './levels.constants';

/**
 * Runs `build` for at most `limit` coadds at once (each holds ~200 MB while it runs), the most recently
 * asked first: the explorer polls what it still wants every RETRY_AFTER_S and drops what it panned away
 * from, so a live ask always outranks an abandoned one. A waiting build nobody asked for in QUEUED_BUILD_STALE_MS
 * is dropped and reported to `dropped`; a started one always finishes. A coadd leaves the queue when
 * its build settles, success or failure, so the next ask after a failure builds again.
 */
export function createBuildQueue(
    build: (coadd: CoaddRef, finestLevel: number) => Promise<LevelManifest>,
    limit: number,
    dropped: (fileSetName: string) => void,
): BuildQueue {
    const builds = new Map<string, QueuedBuild>();
    let running = 0;
    function start(entry: QueuedBuild) {
        entry.started = true;
        running++;
        build(entry.coadd, entry.finestLevel)
            .then(entry.resolve, entry.reject)
            .finally(() => {
                builds.delete(entry.coadd.fileSetName);
                running--;
                next();
            });
    }
    function next() {
        const now = Date.now();
        for (const [fileSetName, entry] of builds) {
            if (entry.started || now - entry.askedAt <= QUEUED_BUILD_STALE_MS) continue;
            builds.delete(fileSetName);
            entry.reject(
                new Error(`${fileSetName}: dropped from the build queue, no longer asked for`),
            );
            dropped(fileSetName);
        }
        while (running < limit) {
            const waiting = [...builds.values()].filter((entry) => !entry.started);
            if (waiting.length === 0) return;
            start(
                waiting.reduce((freshest, entry) =>
                    entry.askedAt > freshest.askedAt ? entry : freshest,
                ),
            );
        }
    }
    return {
        ensure(coadd, finestLevel) {
            const known = builds.get(coadd.fileSetName);
            if (known) {
                known.askedAt = Date.now();
                if (!known.started) known.finestLevel = Math.min(known.finestLevel, finestLevel);
                return known.promise;
            }
            let resolve!: QueuedBuild['resolve'];
            let reject!: QueuedBuild['reject'];
            const promise = new Promise<LevelManifest>((settled, failed) => {
                resolve = settled;
                reject = failed;
            });
            const askedAt = Date.now();
            builds.set(coadd.fileSetName, {
                coadd,
                finestLevel,
                askedAt,
                started: false,
                promise,
                resolve,
                reject,
            });
            next();
            return promise;
        },
    };
}
