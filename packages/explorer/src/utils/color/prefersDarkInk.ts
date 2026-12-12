import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { DARK_INK_MIN_LUMINANCE } from './rgb.constants';

/** WCAG relative luminance: sRGB channels linearised, then weighted by the eye's response. */
function luminance(color: Vec3): number {
    const [r, g, b] = color.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Whether text on `color` (RGB 0–1) reads better dark than light. */
export function prefersDarkInk(color: Vec3): boolean {
    return luminance(color) > DARK_INK_MIN_LUMINANCE;
}
