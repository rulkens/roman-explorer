/**
 * One groupsCheck case for the luminance step: a colour member and a luminance member in one frame.
 * `values` is the colour member's value, then the luminance member's.
 * `amount` is the step's amount; `expected` the resolved sRGB (grey).
 */
export type LuminanceCase = { name: string; values: number[]; amount: number; expected: number };
