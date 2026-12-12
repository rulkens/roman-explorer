import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** The sRGB transfer function, per component. */
export function linearise(srgb: Vec3): Vec3 {
    const f = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return [f(srgb[0]), f(srgb[1]), f(srgb[2])];
}
