import type { Mat2 } from '@roman-explorer/shared/@types/math/Mat2';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** TAN WCS of a coadd core: degrees; `crpix` 0-based pixel [col, row]; `cd` column-major, pc scaled by cdelt per row. */
export type TanWcs = { crval: Vec2; crpix: Vec2; cd: Mat2 };
