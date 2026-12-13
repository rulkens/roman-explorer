/**
 * A decoded MAST preview as one grey channel, the overlay's stand-in until a coadd's floats arrive.
 * Row-major; row 0 is the PNG's top (north) row.
 * Values 0-1 on the preview's own linear p2-p98 scale; NaN = no data.
 */
export type GreyImage = { width: number; height: number; data: Float32Array };
