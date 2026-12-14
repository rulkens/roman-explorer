import type { MosaicState } from '../../../@types/store/MosaicState';
import type { RootState } from '../../../@types/store/RootState';

export function selectMosaic({ mosaic }: RootState): MosaicState {
    return mosaic;
}
