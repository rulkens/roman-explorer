/** A decoded MAST preview: row-major, row 0 the PNG's top (north) row; values 0-1 on its linear p2-p98 scale, NaN = no data. */
export type GreyImage = { width: number; height: number; data: Float32Array };
