import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * One edges bin of a coadd (edgeSamples): its sky direction as a unit vector, and its value less the coadd's seam
 * offset, MJy/sr.
 */
export type EdgeSample = { direction: Vec3; value: number };
