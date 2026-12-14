import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import { COLOUR_MAP_DRAWS } from '../../processingRecipes/steps/colour/colourStep.constants';
import { widestFilter } from '../filters/widestFilter';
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
        // DuJ5: a luminance filter the area lacks draws with the widest mixed filter. Luminance is now a weight
        // on a hued layer, so a stand-in takes no filter out of the colour; off only with nothing mixed.
        const unmixed =
            step.kind === 'luminance' &&
            step.filter !== 'mix' &&
            !areaMix.some((layer) => layer.filter === step.filter);
        if (!unmixed || !step.enabled) return step;
        const standIn = widestFilter(areaMix.map((layer) => layer.filter));
        return standIn ? { ...step, filter: standIn } : { ...step, enabled: false };
    });
    const same = steps.every((step, i) => step === processingRecipe.steps[i]);
    return same ? processingRecipe : { ...processingRecipe, steps };
}
