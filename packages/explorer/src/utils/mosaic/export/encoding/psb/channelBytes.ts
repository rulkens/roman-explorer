import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import { PSB_COMPRESSION_BYTES, PSB_SAMPLE_BYTES } from './psb.constants';

/** One channel's data in bytes, for a layer's rect (top, left, bottom, right): its compression word and raw plane. */
export function channelBytes([top, left, bottom, right]: Vec4): number {
    return PSB_COMPRESSION_BYTES + (bottom - top) * (right - left) * PSB_SAMPLE_BYTES;
}
