import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import { layerColours } from '../color/layerColours';
import { luminanceFilter } from './luminanceFilter';
import { stepOf } from './stepOf';

/**
 * The recipe as saved: the mix's picks live outside it (`MixLayer.color`), so a pick becomes a
 * fixed colour per mixed filter. A colour map ignores picks, so it is left alone; a fixed recipe
 * keeps the colours of filters this area does not show.
 */
export function bakeColours(recipe: Recipe, mix: MixLayer[]): Recipe {
    const colour = stepOf(recipe, 'colour');
    if (colour.mode === 'colormap' || !mix.some((layer) => layer.color)) return recipe;
    const kept = colour.mode === 'fixed' ? colour.colours : {};
    const colours = { ...kept, ...layerColours(colour, mix, luminanceFilter(recipe)) };
    return {
        ...recipe,
        steps: recipe.steps.map((step) =>
            step.kind === 'colour' ? { kind: 'colour', mode: 'fixed', colours } : step,
        ),
    };
}
