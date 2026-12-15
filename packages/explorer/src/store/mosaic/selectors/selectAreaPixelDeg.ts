import type { RootState } from '../../../@types/store/RootState';

/** The coadds' L0 pixel in degrees, null before the first manifest: the export frame's scale at level 0. */
export function selectAreaPixelDeg({ mosaic }: RootState): number | null {
    return mosaic.pixelDeg;
}
