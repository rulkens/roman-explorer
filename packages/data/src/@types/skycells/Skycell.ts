import type { SkycellFilter } from './SkycellFilter';

/** A sky tile with its observed filters. `corners` are [ra, dec] in degrees (ICRS). */
export type Skycell = {
    name: string;
    corners: [number, number][];
    programs: { id: number; title: string }[];
    filters: SkycellFilter[];
};
