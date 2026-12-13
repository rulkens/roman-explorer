/**
 * A filter's sky level and spread (MJy/sr), measured from its pooled histogram.
 * `sky` is the normalise step's `low` percentile; `spread` runs from it to the `high` one.
 * Measured before any per-filter override.
 */
export type MeasuredRange = { sky: number; spread: number };
