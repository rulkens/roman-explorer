/**
 * One brightness bin of two detectors' shared samples, binned on their mean (a+b)/2 (MJy/sr).
 * x and y are the medians of b's and a's samples in it, ex and ey those medians' standard errors,
 * n the sample count.
 */
export type GainBin = { x: number; y: number; n: number; ex: number; ey: number };
