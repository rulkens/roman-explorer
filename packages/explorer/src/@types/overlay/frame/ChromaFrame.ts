import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { BlurFrame } from './BlurFrame';

/**
 * A chroma blur's frame (`chromaFrame`): its row, and the coarse grid it blurs on. `size` is the target in texels and
 * `factor` the screen device px one texel spans, so texel t covers the screen from t · factor.
 */
export type ChromaFrame = BlurFrame & { size: Vec2; factor: number };
