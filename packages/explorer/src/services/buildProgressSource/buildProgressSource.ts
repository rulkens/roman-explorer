import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import {
    PROGRESS_EVENT,
    PROGRESS_SEPARATOR,
} from '@roman-explorer/data/devServer/levels.constants';
import type { BuildProgressSource } from '../../@types/levels/build/BuildProgressSource';
import { PROGRESS_URL, SETTLED_PHASES } from './buildProgressSource.constants';

const settled = (build: CoaddBuild | undefined) =>
    build !== undefined && SETTLED_PHASES.includes(build.phase);

/**
 * The dev server's progress stream over `EventSource`, which reconnects by itself; the server's
 * snapshot on reconnect replaces whatever went stale, so no event ids are needed.
 * `whenSettled` reads only the latest subscription: one scene watches at a time.
 */
export function createBuildProgressSource(): BuildProgressSource {
    let latest = new Map<string, CoaddBuild>();
    const waiters = new Set<(build: CoaddBuild) => void>();

    return {
        subscribe(coadds, onBuild) {
            const builds = new Map<string, CoaddBuild>();
            latest = builds;
            const source = new EventSource(`${PROGRESS_URL}${coadds.join(PROGRESS_SEPARATOR)}`);
            source.addEventListener(PROGRESS_EVENT, (event) => {
                const build: CoaddBuild = JSON.parse(event.data);
                builds.set(build.fileSetName, build);
                onBuild(build);
                if (latest === builds) waiters.forEach((waiter) => waiter(build));
            });
            return () => {
                source.close();
                if (latest === builds) latest = new Map();
            };
        },
        whenSettled(fileSetName, signal) {
            return new Promise((resolve, reject) => {
                if (signal.aborted) return reject(signal.reason);
                if (settled(latest.get(fileSetName))) return resolve();
                const waiter = (build: CoaddBuild) => {
                    if (build.fileSetName !== fileSetName || !settled(build)) return;
                    waiters.delete(waiter);
                    signal.removeEventListener('abort', abort);
                    resolve();
                };
                const abort = () => {
                    waiters.delete(waiter);
                    reject(signal.reason);
                };
                waiters.add(waiter);
                signal.addEventListener('abort', abort, { once: true });
            });
        },
    };
}
