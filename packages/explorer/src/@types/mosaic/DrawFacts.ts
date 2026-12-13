import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * What the GPU has to draw with right now: the facts a step's `idle` reads.
 * `sigmaAvailable`: every mixed filter has its pooled level-0 σ; without it the fade draws nothing.
 * `mixed` is the area's effective mix, by filter.
 */
export type DrawFacts = { sigmaAvailable: boolean; mixed: FilterId[] };
