/**
 * One kind of enclosed NaN island in a coadd's source, as `markHoles` classifies it (`HOLE_RULES`).
 * `rimMedianMin` (MJy/sr): an island matches when the median of its finite rim reaches it; the first match wins.
 * `maxPx`: a matching island up to this size is filled.
 * `saturated`: its pixels are flagged saturated, and one over `maxPx` becomes +Infinity (white); otherwise it stays NaN.
 */
export type HoleRule = { rimMedianMin: number; maxPx: number; saturated: boolean };
