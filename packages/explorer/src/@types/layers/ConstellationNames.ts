import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * The constellation names and where their labels sit, keyed by constellation id (e.g. 'And').
 * `position` is [ra, dec] degrees, RA in -180..180 as vendored from d3-celestial.
 */
export type ConstellationNames = { [id: string]: { name: string; position: Vec2 } };
