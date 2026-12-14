import type { OutputHistogram } from '../../../@types/overlay/histogram/OutputHistogram';
import type { RootState } from '../../../@types/store/RootState';

/** The latest output histogram, or null before the first and whenever the GPU is not ready. */
export function selectOutputHistogram({ mosaic }: RootState): OutputHistogram | null {
    // Derived, not cleared: a lost device has no output, and the last histogram is stale.
    return mosaic.gpu === 'ready' ? mosaic.histogram : null;
}
