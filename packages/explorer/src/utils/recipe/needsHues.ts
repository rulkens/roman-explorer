import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { RecipeRule } from '../../@types/recipe/RecipeRule';
import { STEP_REGISTRY } from '../../recipes/recipes.constants';

/** The rule that `kind`, once on, needs Colour set to Filter hues: a colour map has no chromaticity for it. */
export function needsHues(kind: StepKind): RecipeRule {
    return (steps) => {
        const colour = steps.find((s) => s.kind === 'colour');
        const step = steps.find((s) => s.kind === kind);
        if (colour?.kind !== 'colour' || colour.mode !== 'colormap' || !step) return null;
        const message = `${STEP_REGISTRY[kind].label} needs Colour set to Filter hues`;
        return { step: steps.indexOf(step), message };
    };
}
