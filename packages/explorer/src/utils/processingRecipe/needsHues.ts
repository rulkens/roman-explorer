import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { ProcessingRecipeRule } from '../../@types/processingRecipe/ProcessingRecipeRule';
import { STEP_REGISTRY } from '../../processingRecipes/processingRecipes.constants';

/** The rule that `kind`, once on, needs Colour set to Filter hues: a colour map has no chromaticity for it. */
export function needsHues(kind: StepKind): ProcessingRecipeRule {
    return (steps) => {
        const colour = steps.find((s) => s.kind === 'colour');
        const step = steps.find((s) => s.kind === kind);
        if (colour?.kind !== 'colour' || colour.mode !== 'colormap' || !step?.enabled) return null;
        const message = `${STEP_REGISTRY[kind].label} needs Colour set to Filter hues`;
        return { step: steps.indexOf(step), message };
    };
}
