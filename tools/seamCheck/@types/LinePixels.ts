import type { StripPixel } from './StripPixel';

/**
 * The canvas pixels seam-check reads around one line (`linePixels`), as y · width + x indices.
 * `a` and `b` are its two strips, each in order along the line.
 * `on` is the line itself +-1 px.
 * `mid` is the line's middle on-screen sample, null when none is on screen.
 */
export type LinePixels = { a: StripPixel[]; b: StripPixel[]; on: number[]; mid: number | null };
