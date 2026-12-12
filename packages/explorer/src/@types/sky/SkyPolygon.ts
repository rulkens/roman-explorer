import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** A sky region: [ra, dec] ICRS degrees, at least 3 vertices, any RA convention (0..360 or -180..180). */
export type SkyPolygon = Vec2[];
