import type { Mat2 } from '@roman-explorer/shared/@types/math/Mat2';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * The TAN (gnomonic) WCS that places a coadd's core pixels on the sky.
 * `crval` is the reference [ra, dec] in degrees; `crpix` its 0-based core pixel [col, row].
 * `cd` is in degrees per pixel, column-major: pc scaled by cdelt per row.
 */
export type TanWcs = { crval: Vec2; crpix: Vec2; cd: Mat2 };
