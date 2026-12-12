/**
 * MJy/sr: an enclosed NaN island whose finite rim has at least this median is a saturated core (`saturatedPixels`).
 * Measured over seven program-1020 coadds (F106/F129/F158): every core's rim median was >= 168, every masked
 * pixel's <= 66 (galaxy) and ~0.4 in the sky; a size cap could not split them (sky holes up to 129 px, cores from 1 px).
 */
export const SATURATED_RIM_MIN = 100;
