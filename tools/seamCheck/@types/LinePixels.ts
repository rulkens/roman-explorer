/** Canvas pixel indices (y * width + x) of a line's two strips and of the line itself +-1 px; `mid` the middle
 * on-screen sample of the line, null when none is on screen. */
export type LinePixels = { a: number[]; b: number[]; on: number[]; mid: number | null };
