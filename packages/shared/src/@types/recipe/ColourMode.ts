import type { FilterId } from '../filters/FilterId';
import type { Vec3 } from '../math/Vec3';

export type ColourMode =
    | { mode: 'spread' }
    | { mode: 'fixed'; colours: Record<FilterId, Vec3> } // sRGB 0-1
    | { mode: 'colormap'; map: 'afmhot' | 'grey' };
