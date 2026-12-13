import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * What one draw's Layer uniform record is packed from (`packDisplay`).
 * `anchor` is in view space: m · the mesh anchor, computed in f64.
 * `fileSetName` is the coadd whose background offset applies.
 * `histogram` is that coadd's level-2 histogram once its manifest is known: a preview maps onto it.
 */
export type OverlayDraw = {
    anchor: Vec3;
    filter: FilterId;
    fileSetName: string;
    histogram: Histogram | null;
    preview: boolean;
};
