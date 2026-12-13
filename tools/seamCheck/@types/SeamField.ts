import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/** One block the check runs: its 2x2 skycells, the view the page opens on (near their corner, so the cells
 * reach the skycell cache), the filters it mixes and the preset it draws them with. */
export type SeamField = {
    name: string;
    cells: string[];
    view: string;
    filters: FilterId[];
    preset: string;
};
