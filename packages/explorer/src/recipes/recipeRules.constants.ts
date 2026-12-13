import type { RecipeRule } from '../@types/recipe/RecipeRule';
import { STEP_REGISTRY } from './recipes.constants';

/** Rules that span steps; parseRecipe rejects a breach and the editor disables the pick that would add one. */
export const RECIPE_RULES: RecipeRule[] = [
    (steps) => {
        const colour = steps.find((s) => s.kind === 'colour');
        const combine = steps.find((s) => s.kind === 'combine') ?? STEP_REGISTRY.combine.defaults;
        const breach =
            colour?.kind === 'colour' &&
            colour.mode === 'colormap' &&
            combine.kind === 'combine' &&
            combine.mode !== 'add';
        return breach
            ? { step: steps.indexOf(colour), message: 'Colour map needs Combine set to Add' }
            : null;
    },
    // A map has no chromaticity for a luminance layer to keep.
    (steps) => {
        const colour = steps.find((s) => s.kind === 'colour');
        const luminance = steps.find((s) => s.kind === 'luminance');
        if (colour?.kind !== 'colour' || colour.mode !== 'colormap' || !luminance) return null;
        return {
            step: steps.indexOf(luminance),
            message: 'Luminance needs Colour set to Filter hues',
        };
    },
];
