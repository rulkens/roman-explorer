import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * The constellation stick figures, keyed by constellation id (e.g. 'And').
 * Each figure is a list of polylines of [ra, dec] degrees.
 * RA runs -180..180, as vendored from d3-celestial; the layer wraps it to 0..360.
 */
export type ConstellationLines = { [id: string]: Vec2[][] };
