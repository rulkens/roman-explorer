/**
 * One equation of the sky match, o_a − o_b = d (MJy/sr), between nodes `a` and `b`, weighted by `w`,
 * the samples the two share.
 */
export type SkyEdge = { a: number; b: number; w: number; d: number };
