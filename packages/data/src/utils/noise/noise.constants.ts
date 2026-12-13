/**
 * Cells per side of a level's σ grid: every level side divides by 6, and a level-5 cell keeps
 * 625 px, so clipping a crowded cell still leaves well over SIGMA_MIN_COUNT.
 */
export const SIGMA_GRID = 6;
/** Pixels per cell the estimator reads at most, on a fixed stride. */
export const SIGMA_SAMPLE_MAX = 40_000;
/** Fewer finite pixels than this left after clipping, and a cell's σ is null. */
export const SIGMA_MIN_COUNT = 100;
/** Pixels further than this many σ from the median are sources, not sky. */
export const SIGMA_CLIP = 3;
export const SIGMA_CLIP_ITERATIONS = 5;
/** σ / MAD for a Gaussian: 1 / Φ⁻¹(3/4). */
export const MAD_TO_SIGMA = 1.4826;
/** `sortFloats` digit width: three passes cover a u32, and 2048 counters stay in cache. */
export const RADIX_BITS = 11;
/**
 * Sky grid nodes per side: on level 2 (1200 px) they sit 200 px apart (800 level-0 px, about 44″), each
 * measured over the 200 × 200 window around it.
 */
export const SKY_NODES = 7;
