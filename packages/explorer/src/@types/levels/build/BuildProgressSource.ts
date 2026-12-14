import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';

/**
 * The dev server's build progress stream (`GET /levels/progress`): each watched coadd's `CoaddBuild`.
 * `subscribe` opens one stream and calls `onBuild` with a snapshot per coadd, then every change; it returns the closer.
 * `whenSettled` resolves on the next event that has the coadd `done` or `failed`, never on one seen before
 * the call, and rejects on abort; a coadd no subscription watches never settles.
 */
export type BuildProgressSource = {
    subscribe(coadds: string[], onBuild: (build: CoaddBuild) => void): () => void;
    whenSettled(fileSetName: string, signal: AbortSignal): Promise<void>;
};
