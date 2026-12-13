import type { SkycellFilter } from './SkycellFilter';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A sky tile of Roman's skycell grid, with the programs and coadds that observed it.
 * `corners` are [ra, dec] in degrees (ICRS).
 * `filters` holds the best coadd of each filter, sorted by filter name.
 */
export type Skycell = {
    name: string;
    corners: Vec2[];
    programs: { id: number; title: string }[];
    filters: SkycellFilter[];
};
