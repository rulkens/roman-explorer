import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/** One accumulate draw under `draw`: a 2x2 texture of `values`, r32float from numbers or r16float from f16 bits. */
export type AccumulateMember = { values: number[] | Uint16Array; draw: OverlayDraw };
