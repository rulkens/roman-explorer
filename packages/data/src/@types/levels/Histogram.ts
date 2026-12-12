/** `counts` are equal bins over [min, max] of asinh(v), so two histograms merge by adding counts. */
export type Histogram = { min: number; max: number; counts: number[] };
