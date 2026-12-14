/**
 * MJy/sr: an enclosed NaN island whose finite rim has at least this median is a saturated core (`saturatedPixels`).
 * Measured over seven program-1020 coadds (F106/F129/F158): every core's rim median was >= 168, every masked
 * pixel's <= 66 (galaxy) and ~0.4 in the sky; a size cap could not split them (sky holes up to 129 px, cores from 1 px).
 */
export const SATURATED_RIM_MIN = 100;
/**
 * px: the largest enclosed NaN island `fillSmallHoles` fills. Measured on two Orion F158 coadds (program 1083,
 * 083m06x38y55 and x39y57) after the saturation mask, islands by size: 1 px 6446 / 8314, 2: 208 / 156,
 * 3: 108 / 415, 4: 692 / 1268, 5: 118 / 459, 6: 843 / 911 (in a 3×3 box), then 7: 45 / 60 and a flat tail of
 * tens per size up to a 1 M px coverage gap. The dropouts end at 6. They are NaN: neither coadd holds a single 0.
 */
export const SMALL_HOLE_MAX_PX = 6;
