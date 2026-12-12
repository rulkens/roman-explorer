/** `done` counts tiles finished, failed ones included; `failed` is the skipped subset of `done`. */
export type MosaicProgress = { done: number; total: number; failed: number };
