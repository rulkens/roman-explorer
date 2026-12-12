import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';

/**
 * What one draw's uniform record needs: `anchor` in view space (m · mesh anchor, f64); `fileSetName` the coadd
 * whose offset applies. `histogram` is that coadd's level-2 histogram once its manifest is known: a preview maps onto it.
 * `previewSky` is the preview's own sky (`GreyImage.sky`) when the draw is a preview, null for a float chunk.
 * `coreRect` places the chunk's interior on its level's core, (x0, y0, w, h) fractions, where the σ grid is sampled.
 */
export type OverlayDraw = {
    anchor: Vec3;
    filter: FilterId;
    fileSetName: string;
    histogram: Histogram | null;
    previewSky: number | null;
    coreRect: Vec4;
};
