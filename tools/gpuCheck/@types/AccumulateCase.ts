import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/**
 * One gpuCheck case for the accumulate pass: a single draw read back from its targets.
 * `values` fill a 2x2 r32float texture, drawn under `display` and `draw`.
 */
export type AccumulateCase = {
    values: number[];
    display: MosaicDisplay;
    draw: OverlayDraw;
};
