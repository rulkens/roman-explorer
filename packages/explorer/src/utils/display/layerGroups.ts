import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { LayerGroups } from '../../@types/mosaic/display/LayerGroups';

/** Mixed filters with an exactly equal sRGB colour share a group, numbered in mix order. */
export function layerGroups(colours: Record<FilterId, Vec3>, mix: MixLayer[]): LayerGroups {
    const groups: LayerGroups = { groupOf: {}, colours: [] };
    for (const { filter } of mix) {
        const colour = colours[filter];
        const found = groups.colours.findIndex((c) => c.every((x, k) => x === colour[k]));
        groups.groupOf[filter] = found >= 0 ? found : groups.colours.push(colour) - 1;
    }
    return groups;
}
