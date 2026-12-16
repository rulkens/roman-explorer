import type { SkycellsState } from '../../@types/store/slices/SkycellsState';

export const SKYCELLS_IDLE_FETCH = { status: 'idle', error: null } as const;

export const SKYCELLS_INITIAL_STATE: SkycellsState = {
    view: SKYCELLS_IDLE_FETCH,
    area: SKYCELLS_IDLE_FETCH,
    generation: 0,
    coverageError: null,
};

export const FAILED_HINT =
    'Set up the index with `npm run build-index`, `npm run migrate` and `npm run seed`, then start the API with `npm run dev:api`.';
