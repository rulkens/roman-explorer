import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A blur's row (32 B, `packBlurFrame`): a screen device pixel p (fragment coordinates) reads the blurred target at
 * uv p · uvScale + uvOffset. `sigmaPx` is the Gaussian's σ in target pixels; 0 is off.
 */
export type BlurFrame = { uvScale: Vec2; uvOffset: Vec2; sigmaPx: number };
