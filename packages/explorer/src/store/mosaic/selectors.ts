import type { MosaicState } from '../../@types/store/MosaicState';
import type { RootState } from '../../@types/store/RootState';

export function selectMosaic({ mosaic }: RootState): MosaicState {
    return mosaic;
}

/** Whether noise softening can draw: some filter has a pooled level-0 σ, which a new area has only once its
 * manifests arrive. Softening reads that pooled σ, previews included. */
export function selectSigmaAvailable({ mosaic }: RootState): boolean {
    return Object.values(mosaic.sigmas).some((levels) => (levels[0]?.length ?? 0) > 0);
}
