import type { FetchState } from './FetchState';
import type { FetchTarget } from '../skycells/FetchTarget';

/** `generation` bumps on every merge into the cache; `coverageError` is the coverage layer's own failure. */
export type SkycellsState = Record<FetchTarget, FetchState> & {
    generation: number;
    coverageError: string | null;
};
