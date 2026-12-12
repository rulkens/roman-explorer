/** Each RGB channel's values over the drawn (alpha > 0) pixels of an RGBA buffer; pixels are y * width + x. */
export function channelValues(rgba: Uint8ClampedArray, pixels: number[]): number[][] {
    const drawn = pixels.filter((i) => rgba[4 * i + 3] > 0);
    return [0, 1, 2].map((c) => drawn.map((i) => rgba[4 * i + c]));
}
