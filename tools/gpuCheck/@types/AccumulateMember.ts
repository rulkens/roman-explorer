import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/**
 * One draw a gpu-check case feeds the accumulate shader, standing in for a chunk.
 * `values` fill a 2x2 r32float texture, row-major; `draw` gives its filter and record.
 */
export type AccumulateMember = { values: number[]; draw: OverlayDraw };
