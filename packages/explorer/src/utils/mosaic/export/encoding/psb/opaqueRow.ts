import { SAMPLE_BYTES } from '../../export.constants';
import { PSB_MAX_RUN, PSB_OPAQUE_BYTE } from './psb.constants';

/** One PackBits row of an all-opaque −1 channel `width` px wide: its 2·width 0xff bytes as runs of at most 128. */
export function opaqueRow(width: number): Uint8Array {
    const runs: number[] = [];
    for (let left = width * SAMPLE_BYTES; left > 0; left -= PSB_MAX_RUN)
        runs.push((1 - Math.min(left, PSB_MAX_RUN)) & 0xff, PSB_OPAQUE_BYTE); // the header is an i8
    return Uint8Array.from(runs);
}
