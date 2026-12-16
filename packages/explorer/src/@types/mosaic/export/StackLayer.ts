import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * One filter of the layered stack, bottom to top in recipe order.
 * `rgb` is sRGB 0 to 1, the area's hue for the filter.
 * Built once by stackLayers and read by both encoders.
 */
export type StackLayer = { filter: FilterId; rgb: Vec3 };
