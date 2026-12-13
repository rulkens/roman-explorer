import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * What the GPU has to draw with right now: the facts a step's `idle` reads.
 * `sigmaAvailable`: every mixed filter has its pooled level-0 σ; a layer without one draws Softness.
 * `mixed` is the area's effective mix, by filter.
 * `mixMeasured`: every mixed filter has pooled stats, which balance's anchors need.
 */
export type DrawFacts = { sigmaAvailable: boolean; mixed: FilterId[]; mixMeasured: boolean };
