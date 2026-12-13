/**
 * A decoded MAST preview as grey values, the source of the overlay's preview texture.
 * Row-major, row 0 the PNG's top (north) row; NaN = no data.
 * Values are 0-1 on the preview's linear p2-p98 scale.
 * `sky` is the median of its values with data: its coadd's (p50 - p2) / (p98 - p2), the one
 * level a preview clipped at p98 can measure of itself.
 */
export type GreyImage = { width: number; height: number; data: Float32Array; sky: number };
