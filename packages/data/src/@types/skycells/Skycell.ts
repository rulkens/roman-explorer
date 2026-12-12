import type { SkycellFilter } from './SkycellFilter';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** A sky tile with its observed filters. `corners` are [ra, dec] in degrees (ICRS). */
export type Skycell = {
    name: string;
    corners: Vec2[];
    programs: { id: number; title: string }[];
    filters: SkycellFilter[];
};
