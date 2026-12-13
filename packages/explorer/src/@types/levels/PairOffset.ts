/**
 * The background step between two neighbouring skycells, measured where they overlap.
 * `offset` is median(a - b) over the overlap, in MJy/sr; `a` and `b` are fileSetNames.
 */
export type PairOffset = { a: string; b: string; offset: number };
