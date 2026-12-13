import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A circle on the sky, such as the cap that bounds a drawn polygon.
 * `centre` is [ra, dec] and `radius` an angle, both degrees.
 */
export type SkyCircle = { centre: Vec2; radius: number };
