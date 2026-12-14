import type { TanWcs } from '../levels/TanWcs';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { VisitArray } from './VisitArray';

/**
 * What the float build needs from a coadd's ASDF YAML head.
 * `blocks` gives the index in the file's block list of each array the build asked for (always `data`).
 * `contextPlanes` is the context's leading axis (0 when it was not asked for): input `i` is bit `i % 32` of plane `Math.floor(i / 32)`.
 * `shape` is the source image's [rows, cols]; `wcs` is already shifted onto the core.
 */
export type AsdfTree = {
    blocks: Partial<Record<VisitArray, number>>;
    contextPlanes: number;
    shape: Vec2;
    wcs: TanWcs;
};
