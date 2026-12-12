import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';

/** One coadd's edges file (`cutEdges`), as the stream hands it to the seam measurement. */
export type LevelEdges = { fileSetName: string; edges: LevelImage };
