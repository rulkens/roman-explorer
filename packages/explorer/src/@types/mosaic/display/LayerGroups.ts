import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { LayerParams } from '../../overlay/LayerParams';

/**
 * The colour groups a mix draws in.
 * Filters with an equal sRGB colour stretch as one, their normalised values averaged first.
 * `groupOf` numbers each coloured filter's group in mix order.
 * `groupOf` marks the luminance filter `'luminance'`.
 * `colours[g]` is group g's sRGB colour.
 */
export type LayerGroups = { groupOf: Record<FilterId, LayerParams['group']>; colours: Vec3[] };
