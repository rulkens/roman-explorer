import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * One saturationCheck case: three primary groups drawn through the whole frame, green and blue at `rest` on all four
 * taps, the red member's square chunk `taps` (gutter ring included) with the mask bits `mask` (laid out alike;
 * absent, 0). `expected` is the output pass's display-linear rgb.
 */
export type SaturationCase = {
    name: string;
    taps: number[];
    mask?: number[];
    rest: number;
    expected: Vec3;
};
