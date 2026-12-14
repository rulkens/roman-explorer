import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * What a blur's two passes render into (`blurPasses`): each gets its own texture of this format and size, in target
 * pixels (the base view's, or a coarse share of the screen's).
 */
export type BlurTarget = { format: GPUTextureFormat; size: Vec2 };
