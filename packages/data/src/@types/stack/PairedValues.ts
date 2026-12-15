/**
 * The values two visits' samples hold at the pixels they share, one list each, in pixel order:
 * `a[k]` and `b[k]` are the two visits' values (MJy/sr) at the same pixel.
 */
export type PairedValues = { a: number[]; b: number[] };
