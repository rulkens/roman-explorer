/**
 * One filter's overrides in the normalise step; an absent field keeps the measured value.
 * `sky` and `spread` are in MJy/sr and replace the measured values.
 * `gain` multiplies after normalising.
 */
export type FilterNormalise = { sky?: number; spread?: number; gain?: number };
