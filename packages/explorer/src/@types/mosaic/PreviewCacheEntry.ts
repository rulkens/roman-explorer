/** Holds the promise, not the blob, so channels that want the same preview at the same moment share one fetch. `done` once the body is in: a later abort of that run's signal says nothing about a finished blob. */
export type PreviewCacheEntry = { blob: Promise<Blob>; signal: AbortSignal; done: boolean };
