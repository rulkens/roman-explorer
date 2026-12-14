import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/**
 * One draw a gpu-check case feeds the accumulate shader, standing in for a chunk.
 * `values` fill a square texture, row-major, its gutter ring included: numbers as r32float, f16 bits as a chunk's r16float.
 * `draw` gives its filter and record, and decides how the shader levels the values.
 */
export type AccumulateMember = { values: number[] | Uint16Array; draw: OverlayDraw };
