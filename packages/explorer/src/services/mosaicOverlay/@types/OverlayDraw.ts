import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * What one draw's uniform record needs: `anchor` in view space (m · mesh anchor, f64); `fileSetName` the coadd
 * whose offset applies. `histogram` is that coadd's level-2 histogram once its manifest is known: a preview maps onto it.
 */
export type OverlayDraw = {
    anchor: Vec3;
    filter: FilterId;
    fileSetName: string;
    histogram: Histogram | null;
    preview: boolean;
};
