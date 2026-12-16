import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { BlurFrame } from './BlurFrame';

/**
 * A chroma blur's frame (`chromaFrame`): its row, and the coarse grid it blurs on. `size` is the target in texels,
 * `factor` the screen device px one texel spans and `phase` the window px its origin sits into its coarse texel, so
 * texel t covers the window from t · factor − phase.
 */
export type ChromaFrame = BlurFrame & { size: Vec2; factor: number; phase: Vec2 };
