import type { MosaicState } from '../../../@types/store/slices/MosaicState';
import type { RootState } from '../../../@types/store/RootState';

export function selectMosaic({ mosaic }: RootState): MosaicState {
    return mosaic;
}
