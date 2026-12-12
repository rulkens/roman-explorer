import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { MosaicDisplay } from '../../../packages/explorer/src/@types/mosaic/MosaicDisplay';
import type { OverlayDraw } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OverlayDraw';

/** One accumulate draw: a 2x2 r32float texture of `values` under `display` and `draw`; `sigma` is bound as the drawn
 * level's σ grid (the fade's), `stretchSigma` as level 0's (the stretch's). */
export type AccumulateCase = {
    values: number[];
    display: MosaicDisplay;
    draw: OverlayDraw;
    sigma: LevelImage;
    stretchSigma: LevelImage;
};
