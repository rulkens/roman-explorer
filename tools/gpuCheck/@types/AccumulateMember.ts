import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/**
 * One draw a gpu-check case feeds the accumulate shader, standing in for a chunk or a preview.
 * `values` fill a 2x2 texture: numbers as an r32float preview, f16 bits as an r16float chunk.
 * `draw` gives its filter and record, and decides how the shader levels the values.
 */
export type AccumulateMember = { values: number[] | Uint16Array; draw: OverlayDraw };
