import type { FilterId } from '../filters/FilterId';
import type { Vec3 } from '../math/Vec3';

/**
 * How the colour step gives each mixed filter its colour.
 * 'spread' spreads hues over the mix; 'fixed' names one per filter, so repeats form groups.
 * 'colormap' draws through one map instead of per-filter colours; it needs combine 'add'.
 */
export type ColourMode =
    | { mode: 'spread' }
    | { mode: 'fixed'; colours: Record<FilterId, Vec3> } // sRGB 0-1
    | { mode: 'colormap'; map: 'afmhot' | 'grey' };
