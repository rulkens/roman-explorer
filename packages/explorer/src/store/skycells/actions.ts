import { skycellsSlice } from './skycellsSlice';

export const {
    skycellsRequested,
    skycellsCached,
    skycellsMerged,
    skycellsTooWide,
    skycellsFailed,
    skycellsCancelled,
    coverageFailed,
} = skycellsSlice.actions;
