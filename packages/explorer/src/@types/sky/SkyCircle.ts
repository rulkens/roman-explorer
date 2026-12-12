import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** A circle on the sky: `centre` [ra, dec] and `radius`, both degrees. */
export type SkyCircle = { centre: Vec2; radius: number };
