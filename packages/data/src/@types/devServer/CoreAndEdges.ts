import type { LevelImage } from '../levels/LevelImage';
import type { TanWcs } from '../levels/TanWcs';
import type { MaskedImage } from '../source/MaskedImage';

/**
 * What a build keeps of a coadd's 100 MB source image.
 * `core` is the cropped core (level 0), with its hole-pass mask.
 * `edges` are the binned overlap strips, stacked in `EDGE_SIDES` order.
 * `wcs` is the coadd's TAN WCS, shifted onto the core.
 */
export type CoreAndEdges = { core: MaskedImage; edges: LevelImage; wcs: TanWcs };
