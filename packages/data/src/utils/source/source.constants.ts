import type { HoleRule } from '../../@types/source/HoleRule';

// Measured on real coadds: the figures are in the preview-pyramid spec, "Core fill and saturation mask".
/** MJy/sr: an enclosed NaN island whose finite rim has at least this median is a saturated core. */
export const SATURATED_RIM_MIN = 100;
export const SMALL_HOLE_MAX_PX = 6;
/** About 95% of cores; a bigger one stays +Infinity and draws white. */
export const SATURATED_FILL_MAX_PX = 256;
/** Mask bits: the pixel was saturated (at a coarser level, any pixel of its block was); its value is a fill. */
export const MASK_SATURATED = 1;
export const MASK_FILLED = 2;
/** Cores sit in bright wings, dropouts anywhere: the core rule must come first. */
export const HOLE_RULES: readonly HoleRule[] = [
    { rimMedianMin: SATURATED_RIM_MIN, maxPx: SATURATED_FILL_MAX_PX, saturated: true },
    { rimMedianMin: -Infinity, maxPx: SMALL_HOLE_MAX_PX, saturated: false },
];
export const HOLE_FLOOR_SIGMAS = 7;
/** `skyFloor` reads every this-many-th pixel, ~800 k of a 25 M px source; odd, so no column repeats. */
export const SKY_SAMPLE_STRIDE = 31;
