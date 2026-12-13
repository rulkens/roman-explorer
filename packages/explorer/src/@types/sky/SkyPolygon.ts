import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A region of sky, such as a drawn selection box, given by its outline's vertices.
 * Vertices are [ra, dec] ICRS degrees, at least 3, in any RA convention (0..360 or -180..180).
 */
export type SkyPolygon = Vec2[];
