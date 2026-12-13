import type { StripPixel } from './StripPixel';

/** A line's two strips, in order along it, and the line itself +-1 px (canvas pixel indices); `mid` the middle
 * on-screen sample of the line, null when none is on screen. */
export type LinePixels = { a: StripPixel[]; b: StripPixel[]; on: number[]; mid: number | null };
