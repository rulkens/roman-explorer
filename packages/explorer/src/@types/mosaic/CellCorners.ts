import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * Anything placed on the sky by a skycell's corners, such as a planned tile or a scene cell.
 * Corners are [ra, dec] ICRS degrees.
 */
export type CellCorners = { readonly corners: readonly Vec2[] };
