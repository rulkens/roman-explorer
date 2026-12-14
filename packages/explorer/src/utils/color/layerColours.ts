import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ColourStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/ColourStep';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { mixColors } from './mixColors';

/**
 * Each mixed filter's sRGB colour under the processing recipe: in `hues` an entry's colour, else a hue spread
 * over the mix. A colour map draws every filter with equal weight, so it ignores entry colours.
 */
export function layerColours(colour: ColourStep, mix: MixLayer[]): Record<FilterId, Vec3> {
    if (colour.mode === 'colormap')
        return Object.fromEntries(mix.map((l) => [l.filter, [1, 1, 1]]));
    return Object.fromEntries(mixColors(mix).map((c) => [c.filter, c.color]));
}
