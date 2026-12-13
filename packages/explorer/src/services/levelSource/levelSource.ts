import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import {
    EDGES_SEGMENT,
    LEVELS_ROUTE_PREFIX,
    MANIFEST_SEGMENT,
} from '@roman-explorer/data/devServer/levels.constants';
import { decodeF16Chunk } from '@roman-explorer/data/utils/codec/decodeF16Chunk';
import { decodeF32Chunk } from '@roman-explorer/data/utils/codec/decodeF32Chunk';
import type { BuildProgressSource } from '../../@types/levels/build/BuildProgressSource';
import type { LevelSource } from '../../@types/levels/LevelSource';
import {
    BUILDING_STATUS,
    DEFAULT_RETRY_AFTER_S,
    MAX_POLL_S,
    MS_PER_S,
} from './levelSource.constants';

function waitFor(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
        const abort = () => {
            clearTimeout(timer);
            reject(signal.reason);
        };
        const timer = setTimeout(() => {
            signal.removeEventListener('abort', abort);
            resolve();
        }, ms);
        if (signal.aborted) abort();
        else signal.addEventListener('abort', abort, { once: true });
    });
}

/** The backoff, cut short once the build settles; the loser is aborted, so no timer or waiter lingers. */
async function pause(
    ms: number,
    fileSetName: string,
    signal: AbortSignal,
    settled?: BuildProgressSource['whenSettled'],
): Promise<void> {
    if (!settled) return waitFor(ms, signal);
    const finished = new AbortController();
    const either = AbortSignal.any([signal, finished.signal]);
    try {
        await Promise.race([waitFor(ms, either), settled(fileSetName, either)]);
    } finally {
        finished.abort();
    }
}

async function ok(response: Response, path: string): Promise<Response> {
    if (response.ok) return response;
    throw new Error(`${path}: ${response.status} ${await response.text()}`);
}

/**
 * The dev server's `/levels` routes (`levelRoutes` in packages/data parses these paths).
 * `settled` ends a 202 wait early; the timer stays as the fallback when the progress stream is down.
 */
export function createLevelSource(
    fetcher: typeof fetch = fetch,
    settled?: BuildProgressSource['whenSettled'],
): LevelSource {
    const base = ({ program, fileSetName }: CoaddRef) =>
        `/${LEVELS_ROUTE_PREFIX}/${program}/${fileSetName}`;
    const bytes = async (path: string, signal: AbortSignal) =>
        (await ok(await fetcher(path, { signal }), path)).arrayBuffer();

    async function manifest(coadd: CoaddRef, signal: AbortSignal): Promise<LevelManifest> {
        const path = `${base(coadd)}/${MANIFEST_SEGMENT}`;
        let waitS = 0;
        while (true) {
            const response = await fetcher(path, { signal });
            if (response.status !== BUILDING_STATUS) return (await ok(response, path)).json();
            const retryAfter = Number(response.headers.get('Retry-After')) || DEFAULT_RETRY_AFTER_S;
            waitS = Math.min(MAX_POLL_S, Math.max(retryAfter, waitS * 2));
            await pause(waitS * MS_PER_S, coadd.fileSetName, signal, settled);
        }
    }

    return {
        manifest,
        async chunk(coadd: CoaddRef, key: ChunkKey, signal: AbortSignal) {
            const path = `${base(coadd)}/${key.level}/${key.cx}_${key.cy}`;
            return { ...decodeF16Chunk(await bytes(path, signal)), key };
        },
        async edges(coadd: CoaddRef, signal: AbortSignal) {
            return decodeF32Chunk(await bytes(`${base(coadd)}/${EDGES_SEGMENT}`, signal));
        },
    };
}
