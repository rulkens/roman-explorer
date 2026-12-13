import type { FilterId } from '../filters/FilterId';
import type { Vec3 } from '../math/Vec3';

/**
 * A filter in a processing recipe's mix.
 * `color` is its sRGB colour (0–1); absent, it takes a hue spread over the mix.
 */
export type MixLayer = { readonly filter: FilterId; readonly color?: Vec3 };
