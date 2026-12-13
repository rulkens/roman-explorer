import type { store } from '../../store/store';

/**
 * The whole Redux state, one key per slice.
 * Inferred from the store's reducers, so a slice appears here once it is in store.ts.
 */
export type RootState = ReturnType<typeof store.getState>;
