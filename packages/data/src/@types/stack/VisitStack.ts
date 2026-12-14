/**
 * A stack being summed, `width × height`: per pixel Σ w·x (MJy/sr · weight) and Σ w, f32 (≤ 16 terms of
 * ≤ 4e10 each).
 */
export type VisitStack = { width: number; height: number; sum: Float32Array; weight: Float32Array };
