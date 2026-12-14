import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ColourStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/ColourStep';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { mixColors } from './mixColors';

/**
 * Each mixed filter's sRGB colour under the processing recipe: in `hues` an entry's colour, else a hue spread
 * over the mix. A colour map draws every filter with equal weight, so it ignores entry colours. The
 * `luminance` filter takes no hue in any mode: hues spread over the rest of the mix.
 */
export function layerColours(
    colour: ColourStep,
    mix: MixLayer[],
    luminance: FilterId | null,
): Record<FilterId, Vec3> {
    const hued = mix.filter((l) => l.filter !== luminance);
    if (colour.mode === 'colormap')
        return Object.fromEntries(hued.map((l) => [l.filter, [1, 1, 1]]));
    return Object.fromEntries(mixColors(hued).map((c) => [c.filter, c.color]));
}
