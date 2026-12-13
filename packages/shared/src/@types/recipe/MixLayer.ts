import type { FilterId } from '../filters/FilterId';
import type { Vec3 } from '../math/Vec3';

/** A filter in a recipe's mix; `color` is its sRGB colour (0–1), absent = the colour step's hue. */
export type MixLayer = { readonly filter: FilterId; readonly color?: Vec3 };
