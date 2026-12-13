import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ColourStep } from '@roman-explorer/shared/@types/recipe/steps/ColourStep';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import { mixColors } from './mixColors';

/**
 * Each mixed filter's sRGB colour under the recipe; a person's pick (`MixLayer.color`) wins in
 * `spread` and `fixed`. A colour map draws every filter with equal weight, so it ignores picks; a
 * filter `fixed` does not name is absent, and draws nothing. The `luminance` filter takes no hue in
 * any mode: hues spread over the rest of the mix.
 */
export function layerColours(
    colour: ColourStep,
    mix: MixLayer[],
    luminance: FilterId | null,
): Record<FilterId, Vec3> {
    const hued = mix.filter((l) => l.filter !== luminance);
    if (colour.mode === 'colormap')
        return Object.fromEntries(hued.map((l) => [l.filter, [1, 1, 1]]));
    if (colour.mode === 'spread')
        return Object.fromEntries(mixColors(hued).map((c) => [c.filter, c.color]));
    return Object.fromEntries(
        hued.flatMap((l) => {
            const picked = l.color ?? colour.colours[l.filter];
            return picked ? [[l.filter, picked]] : [];
        }),
    );
}
