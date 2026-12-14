import type { FilterId } from '../../../filters/FilterId';

/**
 * ProcessingRecipe step for LRGB: `filter` takes no hue and sets the image's luminance.
 * The image keeps its own chromaticity.
 * `amount` 0–1: 0 keeps the colour's own luminance, 1 takes the filter's.
 * It draws nothing while `filter` is not in the mix.
 */
export type LuminanceStep = { kind: 'luminance'; filter: FilterId; amount: number };
