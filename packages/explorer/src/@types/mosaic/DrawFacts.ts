import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/** What the GPU has to draw with right now: the facts a step's `idle` reads. */
export type DrawFacts = { sigmaAvailable: boolean; mixed: FilterId[] };
