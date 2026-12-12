import {
    skycellsCached,
    skycellsCancelled,
    skycellsFailed,
    skycellsMerged,
    skycellsRequested,
    skycellsTooWide,
} from './actions';

// Not in skycells.constants.ts: skycellsSlice imports that file, and this one imports the slice.
/** What the coverage fade is computed from besides the view: the view fetch's status. */
export const COVERAGE_OPACITY_WRITERS = [
    skycellsRequested.type,
    skycellsCached.type,
    skycellsMerged.type,
    skycellsTooWide.type,
    skycellsFailed.type,
    skycellsCancelled.type,
];
