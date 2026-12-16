import { sortFloats } from './sortFloats';

/** The middle of `values` (the mean of the two middles when even); NaN for none. */
export function median(values: readonly number[]): number {
    if (values.length === 0) return NaN;
    const sorted = sortFloats(Float32Array.from(values));
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
