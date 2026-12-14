import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';

/**
 * One finishCheck case: a composite colour run through the real resolve and its finishing steps.
 * `rgb` is the composite texel's colour (alpha 1), resolved under `display`.
 * `expected` is the resolved sRGB, by hand.
 */
export type FinishCase = { name: string; rgb: Vec3; display: MosaicDisplay; expected: Vec3 };
