/** Decoded pixels, row-major RGBA, 4 bytes per pixel; `data.length === width * height * 4`. */
export type RgbaImage = { width: number; height: number; data: Uint8ClampedArray };
