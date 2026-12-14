import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * One filter's large-scale sky, MJy/sr: v = c0 + a·ξ + b·η in the gnomonic plane about `centre` (a unit vector),
 * ξ east and η north in arcmin (makeTangentProjector's axes). `coefficients` is (c0, a, b).
 */
export type BackgroundPlane = { centre: Vec3; coefficients: Vec3 };
