import type { FetchState } from '../../skycells/FetchState';
import type { FetchTarget } from '../../skycells/FetchTarget';

/**
 * Skycell fetch status: one FetchState per stream (the live view, a drawn area).
 * `generation` bumps on every merge into the cache; memos over the cache key on it.
 * `coverageError` is the coverage layer's own failure.
 */
export type SkycellsState = Record<FetchTarget, FetchState> & {
    generation: number;
    coverageError: string | null;
};
