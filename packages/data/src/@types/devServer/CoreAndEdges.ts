import type { LevelImage } from '../levels/LevelImage';

/**
 * What a build keeps of a coadd's 100 MB source image.
 * `core` is the cropped core (level 0).
 * `edges` are the binned overlap strips, stacked in `EDGE_SIDES` order.
 */
export type CoreAndEdges = { core: LevelImage; edges: LevelImage };
