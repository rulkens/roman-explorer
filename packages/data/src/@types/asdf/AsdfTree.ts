import type { TanWcs } from '../levels/TanWcs';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { VisitArray } from './VisitArray';

/**
 * What the float build needs from a coadd's ASDF YAML head.
 * `blocks` gives the index in the file's block list of each array the build asked for (always `data`).
 * `contextPlanes` is the context's leading axis (0 when it was not asked for; the bit layout: `contextInputs`).
 * `inputs` is `meta.resample.members`: input i is context id i, bit `i % 32` of plane `⌊i/32⌋` ([] unless the
 * context was asked for).
 * `shape` is the source image's [rows, cols]; `wcs` is already shifted onto the core.
 */
export type AsdfTree = {
    blocks: Partial<Record<VisitArray, number>>;
    contextPlanes: number;
    inputs: string[];
    shape: Vec2;
    wcs: TanWcs;
};
