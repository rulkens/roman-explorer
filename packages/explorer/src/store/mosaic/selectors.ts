import type { MosaicState } from '../../@types/store/MosaicState';
import type { RootState } from '../../@types/store/RootState';

export function selectMosaic({ mosaic }: RootState): MosaicState {
    return mosaic;
}

/** Whether σ reaches the GPU: floats stream (previews-only also covers a build with no level source) and a manifest
 * has been pooled. `pooled` is session-wide, so for a new box this turns true at its start, not at its first manifest. */
export function selectSigmaAvailable({ mosaic }: RootState): boolean {
    return (mosaic.status === 'loading' || mosaic.status === 'ready') && mosaic.pooled.length > 0;
}
