import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';

/**
 * One coadd's edges file: its four border strips of float pixels, binned (`cutEdges`).
 * `fileSetName` names the coadd.
 * The stream hands it to the seam measurement as `levelEdgesArrived`.
 * No reducer keeps it.
 */
export type LevelEdges = { fileSetName: string; edges: LevelImage };
