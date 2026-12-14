import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { LayerGroups } from '../../@types/mosaic/display/LayerGroups';

/**
 * Mixed filters with an exactly equal sRGB colour share a group, numbered in mix order. The `luminance` filter is the group `'luminance'`, whatever its colour, and never
 * takes a colour group's number.
 */
export function layerGroups(
    colours: Record<FilterId, Vec3>,
    mix: MixLayer[],
    luminance: FilterId | null,
): LayerGroups {
    const groups: LayerGroups = { groupOf: {}, colours: [] };
    for (const { filter } of mix) {
        const colour = colours[filter];
        if (filter === luminance) groups.groupOf[filter] = 'luminance';
        if (filter === luminance) continue;
        const found = groups.colours.findIndex((c) => c.every((x, k) => x === colour[k]));
        groups.groupOf[filter] = found >= 0 ? found : groups.colours.push(colour) - 1;
    }
    return groups;
}
