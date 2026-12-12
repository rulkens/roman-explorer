/**
 * A decoded MAST preview: row-major, row 0 the PNG's top (north) row; values 0-1 on its linear p2-p98 scale, NaN = no
 * data. `sky` is the median of its values with data: its coadd's (p50 - p2) / (p98 - p2), the one level a preview
 * clipped at p98 can measure of itself.
 */
export type GreyImage = { width: number; height: number; data: Float32Array; sky: number };
