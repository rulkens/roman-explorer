import type { ClipInspect } from '../../../@types/overlay/histogram/ClipInspect';
import type { RootState } from '../../../@types/store/RootState';

/** The clip overlays the person pinned on. */
export function selectClipInspect({ mosaic }: RootState): ClipInspect {
    return mosaic.clipInspect;
}
