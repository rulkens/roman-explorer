import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * One scene's streaming state, kept by `streamLevelsSaga` until the scene changes.
 * Keys are `requestId`s: `chunkId` for chunks. `inFlight` holds each running request's abort.
 * `resident` is uploaded chunks, least recently used first.
 * `finished` is what this run never asks for again (manifests and edges that arrived, anything that
 * failed), so a failed build is not retried in a loop.
 * `done` and `failed` start from the previews' counts in the slice and add arrivals and failures;
 * `total` is `done` plus what is still wanted.
 */
export type StreamRun = {
    manifests: Record<string, LevelManifest>;
    resident: string[];
    inFlight: Map<string, AbortController>;
    finished: Set<string>;
    failed: number;
    done: number;
    total: number;
};
