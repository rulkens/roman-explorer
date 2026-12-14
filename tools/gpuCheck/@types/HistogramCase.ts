import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { ClipInspect } from '../../../packages/explorer/src/@types/overlay/histogram/ClipInspect';

/**
 * One histogramCheck tint case: the quadrant picture (HISTOGRAM_QUADRANTS) through the output pass with `inspect`'s
 * clip overlays on. `bytes` is each quadrant's expected rgba8 output, in quadrant order.
 * `countsKept`: the case also holds the bins to histogram-known-counts' (counted before the tint).
 */
export type HistogramCase = {
    name: string;
    inspect: ClipInspect;
    bytes: Vec4[];
    countsKept: boolean;
};
