import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * The colour groups a mix draws in: filters with an equal sRGB colour stretch as one (their normalised values
 * averaged first). `groupOf` numbers each coloured filter's group in mix order; `colours[g]` is group g's sRGB colour.
 */
export type LayerGroups = { groupOf: Record<FilterId, number>; colours: Vec3[] };
