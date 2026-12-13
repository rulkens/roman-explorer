import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * One block of 2x2 skycells that seam-check runs, in its own page.
 * `view` is the hash the page opens on: near the cells' corner, so they reach the skycell cache.
 * `filters` are the filters it mixes; `preset` the processing recipe it draws them with.
 */
export type SeamField = {
    name: string;
    cells: string[];
    view: string;
    filters: FilterId[];
    preset: string;
};
