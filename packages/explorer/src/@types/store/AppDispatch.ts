import type { store } from '../../store/store';

/**
 * The store's dispatch function, as `useAppDispatch` types it.
 * Inferred from the store, so a new slice or middleware needs no edit here.
 */
export type AppDispatch = typeof store.dispatch;
