import type { TanWcs } from '../levels/TanWcs';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** What the float build needs from a coadd's YAML head; `shape` is [rows, cols], `wcs` already on the core. */
export type AsdfTree = { source: number; shape: Vec2; wcs: TanWcs };
