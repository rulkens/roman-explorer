import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * The per-draw inputs of one Layer record in the overlay's layer buffer (`packDisplay`).
 * `anchor` is in view space (m · mesh anchor, f64).
 * `fileSetName` names the coadd whose offset applies.
 * `level` is the chunk's, whose pooled σ the fade reads.
 */
export type OverlayDraw = {
    anchor: Vec3;
    filter: FilterId;
    fileSetName: string;
    level: number;
};
