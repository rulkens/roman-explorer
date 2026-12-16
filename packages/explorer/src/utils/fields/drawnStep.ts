import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';

/** The step as the GPU draws it: noise softening with no σ pooled yet falls back to `softness`, as accumulate/fragment.wesl
 * does per layer. */
export function drawnStep(step: Step, sigmaAvailable: boolean): Step {
    if (step.kind !== 'stretch' || step.soften !== 'noise' || sigmaAvailable) return step;
    return { ...step, soften: 'fixed' };
}
