import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A rectangle of a frame, in its device px: `origin` its top-left corner, `size` its width and height.
 * The live overlay's is the whole frame, origin [0, 0] and size devicePx(view).
 */
export type PixelWindow = { origin: Vec2; size: Vec2 };
