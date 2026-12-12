import type { MixLayer } from '../../@types/color/MixLayer';
import type { MosaicDisplay } from '../../@types/mosaic/MosaicDisplay';
import type { RootState } from '../../@types/store/RootState';

export function selectMix({ color }: RootState): MixLayer[] | null {
    return color.mix;
}

export function selectOpacity({ color }: RootState): number {
    return color.opacity;
}

/** Everything that restyles the mosaic without rebuilding it. A fresh object per call, so sagas only. */
export function selectMosaicDisplay({ color }: RootState): MosaicDisplay {
    return { opacity: color.opacity };
}
