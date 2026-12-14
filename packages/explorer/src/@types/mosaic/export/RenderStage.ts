import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * One picture an export renders: a single filter's solo, or the colour composite.
 * Tagged by `kind`; the channel count of each follows from it.
 */
export type RenderStage = { kind: 'filter'; filter: FilterId } | { kind: 'composite' };
