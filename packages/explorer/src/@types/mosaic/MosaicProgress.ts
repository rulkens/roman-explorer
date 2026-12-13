/**
 * How far a mosaic build has got, counted in tiles.
 * `done` counts tiles finished, failed ones included; `failed` is the skipped subset of `done`.
 * `total` is the plan's tile count.
 */
export type MosaicProgress = { done: number; total: number; failed: number };
