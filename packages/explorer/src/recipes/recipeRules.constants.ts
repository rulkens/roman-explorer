import type { RecipeRule } from '../@types/recipe/RecipeRule';
import { needsHues } from '../utils/recipe/needsHues';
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
    needsHues('luminance'),
    needsHues('balance'),
];
