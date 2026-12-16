import type { FilterId } from '../../../filters/FilterId';

/**
 * ProcessingRecipe step for LRGB: `filter` (keeping its hue) sets the image's luminance; 'mix' sets it from every
 * mixed filter, weighted by inverse variance. The image keeps its own chromaticity.
 * `amount` 0–1: 0 keeps the colour's own luminance, 1 takes the filter's.
 * A named filter the area lacks draws with the widest mixed filter (drawnRecipe).
 */
export type LuminanceStep = { kind: 'luminance'; filter: FilterId | 'mix'; amount: number };
