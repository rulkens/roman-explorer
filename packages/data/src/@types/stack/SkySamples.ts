/**
 * One visit's pixels at every `stride`-th index where exactly one input made the pixel: index, value (MJy/sr)
 * and input. Sorted by index, so two visits' samples on one grid merge in a single pass.
 */
export type SkySamples = { pixels: Uint32Array; values: Float32Array; inputs: Uint16Array };
