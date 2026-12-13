import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { OverlayView } from './OverlayView';

/**
 * Local contrast's base view and how the screen reads it.
 * A screen device pixel p (fragment coordinates) lands at base UV p · uvScale + uvOffset.
 * `sigmaPx` is the Gaussian's σ in base-view pixels.
 */
export type ContrastFrame = { view: OverlayView; uvScale: Vec2; uvOffset: Vec2; sigmaPx: number };
