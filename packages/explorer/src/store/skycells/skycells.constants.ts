import type { SkycellsState } from '../../@types/skycells/SkycellsState';

export const SKYCELLS_IDLE_FETCH = { status: 'idle', error: null } as const;

export const SKYCELLS_INITIAL_STATE: SkycellsState = {
    view: SKYCELLS_IDLE_FETCH,
    area: SKYCELLS_IDLE_FETCH,
    generation: 0,
    coverageError: null,
};
