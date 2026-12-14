import type { BlurFrame } from '../../../@types/overlay/frame/BlurFrame';
import { BLUR_FRAME_BYTES } from '../mosaicOverlay.constants';

/** A blur's row, as the blur passes and the output pass bind it (layout: overlayShaders.constants). */
export function packBlurFrame({
    uvScale,
    uvOffset,
    sigmaPx,
}: BlurFrame): Float32Array<ArrayBuffer> {
    const row = new Float32Array(BLUR_FRAME_BYTES / 4);
    row.set([...uvScale, ...uvOffset, sigmaPx]);
    return row;
}
