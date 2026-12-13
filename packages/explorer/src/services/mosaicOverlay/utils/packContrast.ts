import type { ContrastFrame } from '../../../@types/overlay/ContrastFrame';
import { CONTRAST_BYTES } from '../mosaicOverlay.constants';

/** The contrast row the blur and output passes bind (layout: overlayShaders.constants). */
export function packContrast({
    uvScale,
    uvOffset,
    sigmaPx,
}: ContrastFrame): Float32Array<ArrayBuffer> {
    const row = new Float32Array(CONTRAST_BYTES / 4);
    row.set([...uvScale, ...uvOffset, sigmaPx]);
    return row;
}
