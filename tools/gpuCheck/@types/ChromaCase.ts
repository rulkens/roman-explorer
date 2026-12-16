import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/display/MosaicDisplay';

/**
 * One chromaCheck case: one member per colour group at `values[g]`, drawn by `display` through the whole frame.
 * `expected` is the resolve's display-linear rgb.
 */
export type ChromaCase = { name: string; display: MosaicDisplay; values: number[]; expected: Vec3 };
