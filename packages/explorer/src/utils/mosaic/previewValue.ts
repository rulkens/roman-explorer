/**
 * The stretched value (0-255) under one pixel of a MAST preview. Previews are colour-mapped
 * with matplotlib's afmhot (R = 2t, G = 2t - 1/2, B = 2t - 1, each clipped to 0..1), so red
 * alone saturates at half scale. R + G + B rises on every stretch of that map and stays linear
 * where the resize blended two colours, so the sum is inverted piecewise.
 */
export function previewValue(r: number, g: number, b: number): number {
    // 2t while only red rises, 4t - 1/2 once green joins, 2t + 1 once red is full.
    const sum = (r + g + b) / 255;
    const t = sum < 0.5 ? sum / 2 : sum < 2.5 ? (sum + 0.5) / 4 : (sum - 1) / 2;
    return t * 255;
}
