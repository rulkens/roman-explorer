import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import { SAMPLE_BYTES } from '../../export.constants';
import { opaqueRow } from './opaqueRow';
import { PSB_COMPRESSION_BYTES, PSB_ROW_COUNT_BYTES, PSB_TRANSPARENCY } from './psb.constants';

/**
 * Channel `id`'s data in bytes, for a layer's rect (top, left, bottom, right): its compression word, then a colour
 * channel's raw plane, or the −1 channel's PackBits rows with their counts. An empty rect leaves the word alone.
 */
export function channelBytes([top, left, bottom, right]: Vec4, id: number): number {
    const [height, width] = [bottom - top, right - left];
    if (id === PSB_TRANSPARENCY)
        return PSB_COMPRESSION_BYTES + height * (PSB_ROW_COUNT_BYTES + opaqueRow(width).length);
    return PSB_COMPRESSION_BYTES + height * width * SAMPLE_BYTES;
}
