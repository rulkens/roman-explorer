import type { Mat2 } from '@roman-explorer/shared/@types/math/Mat2';

/** Side of a pixel in degrees: sqrt|det cd|, the square root of a pixel's sky area. */
export function pixelScaleDeg(cd: Mat2): number {
    return Math.sqrt(Math.abs(cd[0] * cd[3] - cd[1] * cd[2]));
}
