/**
 * One zoom the seam check views the block's corner at.
 * `fovDeg` is the field of view in degrees.
 * The zoom fails unless every coadd draws one level within [minLevel, maxLevel].
 */
export type SeamZoom = { name: string; fovDeg: number; minLevel: number; maxLevel: number };
