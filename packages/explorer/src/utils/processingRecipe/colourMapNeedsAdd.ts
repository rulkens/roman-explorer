import type { ProcessingRecipeRule } from '../../@types/processingRecipe/ProcessingRecipeRule';
import { STEP_REGISTRY } from '../../processingRecipes/processingRecipes.constants';

/** A colour map has one channel to draw, so Combine must be Add (its default when the step is absent). */
export const colourMapNeedsAdd: ProcessingRecipeRule = (steps) => {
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
};
