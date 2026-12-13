import type { FilterId } from '../../filters/FilterId';

/** LRGB: `filter` takes no hue and sets the image's luminance, keeping its chromaticity. `amount` 0–1: 0 keeps the
 * colour's own luminance, 1 takes the filter's. */
export type LuminanceStep = { kind: 'luminance'; filter: FilterId; amount: number };
