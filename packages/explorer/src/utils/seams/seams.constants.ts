import type { EdgeSide } from '@roman-explorer/data/@types/levels/EdgeSide';
import { CORE_PX } from '@roman-explorer/data/utils/levels/levels.constants';

/** Neighbouring skycells sit one core apart; the crpix step is B - A in pixels. */
export const SKYCELL_STEP_PX = CORE_PX;
/** The strip of the neighbour that shows the same sky as a given side. */
export const OPPOSITE_SIDE: Record<EdgeSide, EdgeSide> = {
    xLow: 'xHigh',
    xHigh: 'xLow',
    yLow: 'yHigh',
    yHigh: 'yLow',
};
/**
 * The least σ a pair's offset is trusted to, MJy/sr: about the quietest sky's level-5 pixel noise (NGC 2862 F106,
 * 1.2e-3), so steps under it are alike to the eye. A pair whose strips share one visit has MAD 0, and at 1e-6 the
 * solve put a sub-noise misclosure all on the other lines (seam-check ngc2862 contrast 0.88 -> 1.03 σ).
 */
export const PAIR_SIGMA_FLOOR = 1e-3;
/** A filter's plane starts from the bins under its pooled p50 plus this many level-0 σ: stars and nebulae stay out. */
export const PLANE_START_SIGMAS = 3;
/** Rounds of fit-then-clip; each refits on the bins the last one kept. */
export const PLANE_ROUNDS = 3;
/** The clip, in MADs of the residuals about the plane: bright sources sit above it, so the high side is tighter. */
export const PLANE_CLIP_HIGH = 2.5;
export const PLANE_CLIP_LOW = 4;
/** A plane has three coefficients: fewer kept bins, or bins on one line, fit none. */
export const PLANE_MIN_SAMPLES = 3;
/** The plane's ξ, η unit: arcmin per radian. */
export const ARCMIN_PER_RAD = (180 * 60) / Math.PI;
/** Bins whose (ξ, η) spread has a determinant under this share of its squared trace lie on one line. */
export const PLANE_COLLINEAR = 1e-9;
