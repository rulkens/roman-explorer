import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * The per-draw inputs of one Layer record in the overlay's layer buffer (`packDisplay`).
 * `anchor` is in view space (m · mesh anchor, f64).
 * `fileSetName` names the coadd whose offset applies.
 * `histogram` is that coadd's level-2 histogram once its manifest is known: a preview maps onto it.
 * `previewSky` is the preview's own sky (`GreyImage.sky`) for a preview, null for a float chunk.
 * `level` is the chunk's, whose pooled σ the fade reads; a preview's is 0 and unused (no fade on previews).
 */
export type OverlayDraw = {
    anchor: Vec3;
    filter: FilterId;
    fileSetName: string;
    histogram: Histogram | null;
    previewSky: number | null;
    level: number;
};
