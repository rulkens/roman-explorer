import type { Rgb } from '../../@types/color/Rgb';

/**
 * The filter chart's selected set, read off the three-channel override. Interim: it goes
 * once the colour slice holds the set itself.
 */
export function selectedFromRgb(rgb: Rgb): string[] {
    // Filter ids sort lexically in wavelength order, so a plain sort is wavelength order.
    return [...new Set([rgb.r, rgb.g, rgb.b])].sort();
}
