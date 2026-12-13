import type { FilterId } from '../filters/FilterId';
import type { Vec3 } from '../math/Vec3';

/** A filter in the colour mix; `color` is the person's pick (RGB weights 0–1), absent = its automatic hue. */
export type MixLayer = { readonly filter: FilterId; readonly color?: Vec3 };
