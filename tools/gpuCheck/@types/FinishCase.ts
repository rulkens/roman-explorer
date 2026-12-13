import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';

/** One finish case: the composite texel's colour `rgb` (alpha 1, add) resolved under `display`, expected as the
 * resolved sRGB `expected`. */
export type FinishCase = { name: string; rgb: Vec3; display: MosaicDisplay; expected: Vec3 };
