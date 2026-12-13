import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * One mixed filter's coadd in a planned tile: the file the tile draws for that filter.
 * Its colour is a display uniform, not part of the layer, so a colour pick never changes the plan.
 */
export type MosaicLayer = { readonly filter: FilterId; readonly coadd: CoaddRef };
