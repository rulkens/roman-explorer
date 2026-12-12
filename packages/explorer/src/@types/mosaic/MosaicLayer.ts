import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/** One mixed filter's coadd in a tile; its colour is a display uniform, so a pick never changes the plan. */
export type MosaicLayer = { readonly filter: FilterId; readonly coadd: CoaddRef };
