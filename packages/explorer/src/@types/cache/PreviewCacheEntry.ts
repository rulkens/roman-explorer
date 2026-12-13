/**
 * One preview PNG fetch held in the preview cache, keyed by its URL.
 * It holds the promise, not the blob, so layers wanting the same preview at once share one fetch.
 * `signal` is the abort signal of the run that started the fetch.
 * `done` once the body is in: a later abort of that signal says nothing about a finished blob.
 */
export type PreviewCacheEntry = { blob: Promise<Blob>; signal: AbortSignal; done: boolean };
