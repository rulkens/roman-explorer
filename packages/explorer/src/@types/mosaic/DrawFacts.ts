import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/** What the GPU has to draw with right now: the facts a step's `idle` reads. `mixMeasured`: every mixed filter has
 * pooled stats (`mixMeasured`), which balance's anchors need. */
export type DrawFacts = { sigmaAvailable: boolean; mixed: FilterId[]; mixMeasured: boolean };
