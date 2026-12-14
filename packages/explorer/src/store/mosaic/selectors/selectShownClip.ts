import type { ClipInspect } from '../../../@types/overlay/histogram/ClipInspect';
import type { RootState } from '../../../@types/store/RootState';
import { CLIP_INSPECT_OFF } from '../../../utils/mosaic/histogram/histogram.constants';

/**
 * The clip overlay drawn: the hovered side alone while one is hovered, else the pins (preview ?? inspect).
 * A fresh object while hovering, so for sagas only.
 */
export function selectShownClip({ mosaic }: RootState): ClipInspect {
    const { clipPreview, clipInspect } = mosaic;
    return clipPreview ? { ...CLIP_INSPECT_OFF, [clipPreview]: true } : clipInspect;
}
