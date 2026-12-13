import type { MosaicState } from '../../@types/store/MosaicState';
import type { RootState } from '../../@types/store/RootState';

export function selectMosaic({ mosaic }: RootState): MosaicState {
    return mosaic;
}

/** WebGPU is missing for the session: no colour previews at all. */
export function selectGpuMissing({ mosaic }: RootState): boolean {
    return mosaic.gpu === 'unsupported';
}
