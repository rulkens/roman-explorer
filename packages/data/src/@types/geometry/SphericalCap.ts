import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** A disc on the unit sphere: unit-vector `centre` and angular `radius` in radians. */
export type SphericalCap = { centre: Vec3; radius: number };
