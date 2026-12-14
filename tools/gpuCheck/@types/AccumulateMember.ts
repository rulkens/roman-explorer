import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/**
 * One draw a gpu-check case feeds the accumulate shader, standing in for a chunk.
 * `values` fill a square r16float texture, row-major, its gutter ring included, rounded to f16 on upload.
 * `mask` holds the texels' MASK_SATURATED | MASK_FILLED bits, laid out like `values`; absent, every texel is ordinary.
 * `draw` gives its filter and record, and decides how the shader levels the values.
 */
export type AccumulateMember = { values: number[]; mask?: number[]; draw: OverlayDraw };
