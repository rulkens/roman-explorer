import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MosaicState } from '../../@types/store/MosaicState';
import type { RootState } from '../../@types/store/RootState';

export function selectMosaic({ mosaic }: RootState): MosaicState {
    return mosaic;
}

/** Each filter's σ pool over the current area's coadds; `everyFilterHasSigma` reads it against the area's mix. */
export function selectSigmas({ mosaic }: RootState): Record<FilterId, number[][]> {
    return mosaic.sigmas;
}
