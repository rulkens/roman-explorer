/**
 * A rectangle of 16-bit samples, row-major and interleaved.
 * `channels` is 1 for a filter stage and 3 for the composite.
 */
export type PixelBlock = { width: number; height: number; channels: 1 | 3; data: Uint16Array };
