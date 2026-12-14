import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import { COLOUR_MAP_DRAWS } from '../../processingRecipes/steps/colour/colourStep.constants';
import { inertSteps } from './inertSteps';

/**
 * The processing recipe as the area draws it: the one place that decides how a step the context makes
 * meaningless draws. The stored recipe is intent and is never rewritten for context; everything that
 * draws or shows what is drawn reads this. The same object back when nothing changes, for memos.
 */
export function drawnRecipe(
    processingRecipe: ProcessingRecipe,
    areaMix: MixLayer[],
): ProcessingRecipe {
    const inert = inertSteps(processingRecipe);
    const steps = processingRecipe.steps.map((step): Step => {
        if (inert.includes(step.kind)) return { ...step, ...COLOUR_MAP_DRAWS[step.kind] } as Step;
        // Owner ruling: a luminance filter the area lacks draws as off, no stand-in; a mixed filter as
        // stand-in re-spreads the other hues over one fewer filter and wrecks the colour.
        const unmixed =
            step.kind === 'luminance' && !areaMix.some((layer) => layer.filter === step.filter);
        return unmixed && step.enabled ? { ...step, enabled: false } : step;
    });
    const same = steps.every((step, i) => step === processingRecipe.steps[i]);
    return same ? processingRecipe : { ...processingRecipe, steps };
}
