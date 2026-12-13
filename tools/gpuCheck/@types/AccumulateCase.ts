import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/** One accumulate draw: a 2x2 r32float texture of `values` under `display` and `draw`. */
export type AccumulateCase = {
    values: number[];
    display: MosaicDisplay;
    draw: OverlayDraw;
};
