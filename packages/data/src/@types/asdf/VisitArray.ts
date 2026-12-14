/**
 * A named array of a coadd's ASDF, as the tree names it under `roman`.
 * `data` is the science image (MJy/sr), `weight` its inverse variance, `context` one bit per input exposure.
 */
export type VisitArray = 'data' | 'weight' | 'context';
