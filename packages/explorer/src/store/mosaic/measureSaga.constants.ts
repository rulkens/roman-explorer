/**
 * Each batch re-pools every kept histogram (16 384 bins each) and re-solves the seams, then restyles the whole
 * mosaic. On a warm cache manifests and edges land back to back, two lanes at a time, so one pass per window instead
 * of one per arrival keeps a 16-cell area from restyling on every one.
 */
export const MEASURE_THROTTLE_MS = 500;
