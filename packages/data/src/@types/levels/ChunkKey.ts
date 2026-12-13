/**
 * Names one chunk of a coadd's float pyramid.
 * `level` 0 is the full-resolution core; `cx`, `cy` are its column and row in that level's grid.
 */
export type ChunkKey = { fileSetName: string; level: number; cx: number; cy: number };
