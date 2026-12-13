import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * The state of one scene's float-level stream, held by `streamLevelsSaga` for that run.
 * `inFlight` and `finished` are keyed by `requestId` (`chunkId` for chunks).
 * `manifests` is keyed by fileSetName.
 * `finished` is what this run never asks for again (manifests and edges that arrived, anything
 * that failed), so a failed build is not retried in a loop.
 * `done` and `failed` start from the previews' counts in the slice and add arrivals and failures.
 * `total` is `done` plus what is still wanted.
 */
export type StreamRun = {
    manifests: Record<string, LevelManifest>;
    inFlight: Map<string, AbortController>;
    finished: Set<string>;
    failed: number;
    done: number;
    total: number;
};
