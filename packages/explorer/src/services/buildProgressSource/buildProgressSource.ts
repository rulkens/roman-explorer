import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import {
    PROGRESS_EVENT,
    PROGRESS_SEPARATOR,
    SETTLED_BUILD_PHASES,
} from '@roman-explorer/data/devServer/levels.constants';
import type { BuildProgressSource } from '../../@types/levels/build/BuildProgressSource';
import { PROGRESS_URL } from './buildProgressSource.constants';

/**
 * The dev server's progress stream over `EventSource`, which reconnects by itself; the server's
 * snapshot on reconnect replaces whatever went stale, so no event ids are needed.
 * `whenSettled` counts only events after the call: its caller just got a 202, so a settled state
 * seen before is stale (failed before "Build again", done before a cache clear).
 */
export function createBuildProgressSource(): BuildProgressSource {
    const waiters = new Set<(build: CoaddBuild) => void>();

    return {
        subscribe(coadds, onBuild) {
            const source = new EventSource(`${PROGRESS_URL}${coadds.join(PROGRESS_SEPARATOR)}`);
            source.addEventListener(PROGRESS_EVENT, (event) => {
                const build: CoaddBuild = JSON.parse(event.data);
                onBuild(build);
                waiters.forEach((waiter) => waiter(build));
            });
            return () => source.close();
        },
        whenSettled(fileSetName, signal) {
            return new Promise((resolve, reject) => {
                if (signal.aborted) return reject(signal.reason);
                const waiter = (build: CoaddBuild) => {
                    if (build.fileSetName !== fileSetName) return;
                    if (!SETTLED_BUILD_PHASES.includes(build.phase)) return;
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
