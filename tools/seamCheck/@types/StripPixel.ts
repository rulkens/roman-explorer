/** A canvas pixel (y * width + x) of a line's strip and its signed depth d from the line, device px: d > 0 on
 * side A (the line's `inward`), d < 0 on side B. The ramp fit reads d; the outer-edge check only the pixel. */
export type StripPixel = { pixel: number; d: number };
