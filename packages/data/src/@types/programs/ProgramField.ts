import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Footprint } from './Footprint';

/**
 * One contiguous patch of sky a program covered: skycells within 1.5 skycell widths of a neighbour.
 * `centre` is [ra, dec] degrees, the mean direction of its skycell centres.
 * `fovDeg` is the explorer view across that frames it (diameter × margin); `areaDeg2` is square degrees.
 * `thumb` is the fileSetName of the coadd whose MAST thumbnail stands for the field, or null.
 */
export type ProgramField = {
    centre: Vec2;
    fovDeg: number;
    skycells: number;
    areaDeg2: number;
    filters: string[];
    thumb: string | null;
    footprint: Footprint;
};
