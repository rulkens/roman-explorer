import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';

/**
 * One part of a press image the bench renders and scores.
 * `rect` is [x0, y0, x1, y1] as fractions of the reference image, y down; [0, 0, 1, 1] is the whole image.
 * A crop about BENCH_WIDTH_PX reference pixels wide compares at the reference's own resolution.
 */
export type PressFrame = { name: string; rect: Vec4 };
