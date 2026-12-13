/**
 * A float image of a coadd: its source, a pyramid level or the binned edge strips.
 * Row-major, `width × height` values; NaN marks no data.
 */
export type LevelImage = { width: number; height: number; data: Float32Array };
