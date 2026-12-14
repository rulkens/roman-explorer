import type { HoleRule } from '../../@types/source/HoleRule';

/**
 * MJy/sr: an enclosed NaN island whose finite rim has at least this median is a saturated core.
 * Measured over seven program-1020 coadds (F106/F129/F158): every core's rim median was >= 168, every masked
 * pixel's <= 66 (galaxy) and ~0.4 in the sky; a size cap could not split them (sky holes up to 129 px, cores from 1 px).
 */
export const SATURATED_RIM_MIN = 100;
/**
 * px: the largest dropout (an enclosed NaN island that is not a core) the hole pass fills. Measured on two Orion
 * F158 coadds (program 1083, 083m06x38y55 and x39y57) after the saturation mask, islands by size: 1 px 6446 / 8314,
 * 2: 208 / 156, 3: 108 / 415, 4: 692 / 1268, 5: 118 / 459, 6: 843 / 911 (in a 3×3 box), then 7: 45 / 60 and a flat
 * tail of tens per size up to a 1 M px coverage gap. The dropouts end at 6. They are NaN: neither coadd holds a 0.
 */
export const SMALL_HOLE_MAX_PX = 6;
/**
 * px: the largest saturated core the hole pass fills. On Orion and Carina F158 and F213 the p99 core is 13–28 px
 * across, and 256 px covers about 95% of cores on all four; the 400–1400 px cores of the brightest stars stay
 * +Infinity and draw white.
 */
export const SATURATED_FILL_MAX_PX = 256;
/** Mask bits: the pixel was saturated (at a coarser level, any pixel of its block was); its value is a fill. */
export const MASK_SATURATED = 1;
export const MASK_FILLED = 2;
/** Cores sit in bright wings, dropouts anywhere: the core rule must come first. */
export const HOLE_RULES: readonly HoleRule[] = [
    { rimMedianMin: SATURATED_RIM_MIN, maxPx: SATURATED_FILL_MAX_PX, saturated: true },
    { rimMedianMin: -Infinity, maxPx: SMALL_HOLE_MAX_PX, saturated: false },
];
/**
 * σ under the sky (`skyFloor`) below which a pixel is a hole. Over 475 cached coadds' L0 the share of pixels
 * below drops from 2.9e-2 at 5σ to 1.5e-4 at 7σ, then barely moves (1.1e-4 at 10σ); Orion F062 coadds sit at
 * sky −1.5 and 0.06 with 93% and 48% of pixels negative, so the floor is sky-relative, not 0.
 */
export const HOLE_FLOOR_SIGMAS = 7;
/** px: `skyFloor` reads every this-many-th pixel, ~800 k of a 25 M px source; odd, so no column repeats. */
export const SKY_SAMPLE_STRIDE = 31;
