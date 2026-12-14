import { MAD_TO_SIGMA } from '../noise/noise.constants';
import { sortFloats } from '../noise/sortFloats';

/**
 * The value `sigmas` σ under the sky of `data`: median − sigmas · MAD_TO_SIGMA · MAD over every `stride`-th
 * finite pixel, unclipped (sources widen σ, which only lowers the floor). NaN when no pixel is finite.
 */
export function skyFloor(data: Float32Array, stride: number, sigmas: number): number {
    const sample: number[] = [];
    for (let p = 0; p < data.length; p += stride)
        if (Number.isFinite(data[p])) sample.push(data[p]);
    if (!sample.length) return NaN;
    const median = (values: Float32Array) => sortFloats(values)[values.length >> 1];
    const sky = median(Float32Array.from(sample));
    const mad = median(Float32Array.from(sample, (v) => Math.abs(v - sky)));
    return sky - sigmas * MAD_TO_SIGMA * mad;
}
