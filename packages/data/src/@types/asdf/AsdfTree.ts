import type { TanWcs } from '../levels/TanWcs';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * What the float build needs from a coadd's ASDF YAML head.
 * `source` is the science block's index in the file's block list.
 * `shape` is the source image's [rows, cols]; `wcs` is already shifted onto the core.
 */
export type AsdfTree = { source: number; shape: Vec2; wcs: TanWcs };
