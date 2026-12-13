/**
 * Decoded 8-bit pixels of a preview or a composed tile, shaped like a canvas ImageData.
 * Row-major RGBA, 4 bytes per pixel; `data.length === width * height * 4`.
 */
export type RgbaImage = { width: number; height: number; data: Uint8ClampedArray };
