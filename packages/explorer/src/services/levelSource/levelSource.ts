import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import {
    EDGES_SEGMENT,
    BUILT_TO_QUERY,
    FINEST_QUERY,
    LEVELS_ROUTE_PREFIX,
    MANIFEST_SEGMENT,
    MASK_SEGMENT_SUFFIX,
} from '@roman-explorer/data/devServer/levels.constants';
import { decodeF16Chunk } from '@roman-explorer/data/utils/codec/decodeF16Chunk';
import { decodeF32Chunk } from '@roman-explorer/data/utils/codec/decodeF32Chunk';
import { decodeMaskChunk } from '@roman-explorer/data/utils/codec/decodeMaskChunk';
import type { BuildProgressSource } from '../../@types/levels/build/BuildProgressSource';
import type { LevelSource } from '../../@types/levels/LevelSource';
import { BUILDING_STATUS, DEFAULT_RETRY_AFTER_S, MS_PER_S } from './levelSource.constants';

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

/** The wait between polls, cut short once the build settles; the loser is aborted, so no timer or waiter lingers. */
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
 * Any route may answer 202 while a build runs (a cold coadd, a level a partial pyramid lacks, or
 * a set mid-swap); `settled` ends that wait early; the timer stays as the fallback when the progress stream is down.
 */
export function createLevelSource(
    fetcher: typeof fetch = fetch,
    settled?: BuildProgressSource['whenSettled'],
): LevelSource {
    const base = ({ program, fileSetName }: CoaddRef) =>
        `/${LEVELS_ROUTE_PREFIX}/${program}/${fileSetName}`;
    /**
     * The response once any build behind it has landed: a 202 is polled every Retry-After, woken by `settled`.
     * No backoff: each poll refreshes the ask in the server's freshest-first build queue (`buildQueue`).
     */
    async function fetchBuilt(
        path: string,
        fileSetName: string,
        signal: AbortSignal,
    ): Promise<Response> {
        while (true) {
            const response = await fetcher(path, { signal });
            if (response.status !== BUILDING_STATUS) return ok(response, path);
            const waitS = Number(response.headers.get('Retry-After')) || DEFAULT_RETRY_AFTER_S;
            await pause(waitS * MS_PER_S, fileSetName, signal, settled);
        }
    }

    return {
        async manifest(coadd: CoaddRef, coldBuildLevel: number, signal: AbortSignal) {
            const path = `${base(coadd)}/${MANIFEST_SEGMENT}?${FINEST_QUERY}=${coldBuildLevel}`;
            return (await fetchBuilt(path, coadd.fileSetName, signal)).json();
        },
        async builtManifest(coadd: CoaddRef, level: number, signal: AbortSignal) {
            const path = `${base(coadd)}/${MANIFEST_SEGMENT}?${BUILT_TO_QUERY}=${level}`;
            return (await fetchBuilt(path, coadd.fileSetName, signal)).json();
        },
        async chunk(coadd: CoaddRef, key: ChunkKey, signal: AbortSignal) {
            const path = `${base(coadd)}/${key.level}/${key.cx}_${key.cy}`;
            const maskPath = `${path}${MASK_SEGMENT_SUFFIX}`;
            // The first rejection aborts its sibling, so it stops polling 202s.
            const failed = new AbortController();
            const either = AbortSignal.any([signal, failed.signal]);
            const fetchBytes = (piece: string) =>
                fetchBuilt(piece, coadd.fileSetName, either)
                    .then((response) => response.arrayBuffer())
                    .catch((error) => {
                        failed.abort(error);
                        throw error;
                    });
            const [values, maskBytes] = await Promise.all([fetchBytes(path), fetchBytes(maskPath)]);
            const chunk = decodeF16Chunk(values);
            const { width, height, mask } = decodeMaskChunk(maskBytes);
            if (width !== chunk.width || height !== chunk.height)
                throw new Error(
                    `${maskPath}: ${width}x${height}, values ${chunk.width}x${chunk.height}`,
                );
            return { ...chunk, mask, key };
        },
        async edges(coadd: CoaddRef, signal: AbortSignal) {
            const path = `${base(coadd)}/${EDGES_SEGMENT}`;
            const response = await fetchBuilt(path, coadd.fileSetName, signal);
            return decodeF32Chunk(await response.arrayBuffer());
        },
    };
}
