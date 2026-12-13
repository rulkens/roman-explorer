/**
 * The canvas pixels the seam check samples around one line, as indices y * width + x.
 * `a` and `b` are the strips on each side, `a` on the line's inward side.
 * `on` is the line itself +-1 px.
 * `mid` is the middle on-screen sample of the line, null when none is on screen.
 */
export type LinePixels = { a: number[]; b: number[]; on: number[]; mid: number | null };
