import type { LevelImage } from '../levels/LevelImage';

/** What a build keeps of the 100 MB source: the cropped core (level 0) and the binned overlap strips. */
export type CoreAndEdges = { core: LevelImage; edges: LevelImage };
