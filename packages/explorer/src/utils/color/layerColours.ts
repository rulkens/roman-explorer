import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ColourStep } from '@roman-explorer/shared/@types/recipe/steps/ColourStep';
import type { MixLayer } from '../../@types/color/MixLayer';
import { mixColors } from './mixColors';

/**
 * Each mixed filter's sRGB colour under the recipe; a person's pick (`MixLayer.color`) wins in
 * `spread` and `fixed`. A colour map draws every filter with equal weight, so it ignores picks; a
 * filter `fixed` does not name is absent, and draws nothing.
 */
export function layerColours(colour: ColourStep, mix: MixLayer[]): Record<FilterId, Vec3> {
    if (colour.mode === 'colormap')
        return Object.fromEntries(mix.map((l) => [l.filter, [1, 1, 1]]));
    if (colour.mode === 'spread')
        return Object.fromEntries(mixColors(mix).map((c) => [c.filter, c.color]));
    return Object.fromEntries(
        mix.flatMap((l) => {
            const picked = l.color ?? colour.colours[l.filter];
            return picked ? [[l.filter, picked]] : [];
        }),
    );
}
