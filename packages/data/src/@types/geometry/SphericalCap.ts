import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * A disc on the unit sphere: every direction within `radius` of `centre`.
 * `centre` is a unit vector; `radius` is an angle in radians.
 */
export type SphericalCap = { centre: Vec3; radius: number };
