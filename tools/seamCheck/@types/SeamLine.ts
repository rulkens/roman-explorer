import type { TanWcs } from '@roman-explorer/data/@types/levels/TanWcs';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A straight line the seam check measures across: a cell boundary, an outer edge or a chunk border.
 * `from` and `to` are in one coadd's core pixels, placed on the sky by `wcs`.
 * `inward` points (in pixels) to side A.
 */
export type SeamLine = { name: string; wcs: TanWcs; from: Vec2; to: Vec2; inward: Vec2 };
