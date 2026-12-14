import type { LevelImage } from '../levels/LevelImage';
import type { MaskedImage } from '../source/MaskedImage';

/**
 * What a build keeps of a coadd's 100 MB source image.
 * `core` is the cropped core (level 0), with its hole-pass mask.
 * `edges` are the binned overlap strips, stacked in `EDGE_SIDES` order.
 */
export type CoreAndEdges = { core: MaskedImage; edges: LevelImage };
