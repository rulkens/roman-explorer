/**
 * One groupsCheck case for the luminance step: two colour groups of one member each, the second weighted into luminance.
 * `values` is the first member's value, then the luminance-weighted one's.
 * `amount` is the step's amount; `expected` the resolved sRGB (grey).
 */
export type LuminanceCase = { name: string; values: number[]; amount: number; expected: number };
