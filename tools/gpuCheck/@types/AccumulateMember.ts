import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/** One accumulate draw: a 2x2 r32float texture of `values` under `draw`. */
export type AccumulateMember = { values: number[]; draw: OverlayDraw };
