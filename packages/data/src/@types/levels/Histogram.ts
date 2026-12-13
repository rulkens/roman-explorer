/**
 * A histogram of an image's finite pixel values v (MJy/sr), binned in asinh(v).
 * `counts` are equal bins over [min, max] of asinh(v), so two histograms merge by adding counts.
 * Values outside [min, max] land in the edge bins.
 */
export type Histogram = { min: number; max: number; counts: number[] };
