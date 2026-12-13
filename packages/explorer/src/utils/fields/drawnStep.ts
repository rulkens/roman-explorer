import type { Step } from '@roman-explorer/shared/@types/recipe/Step';

/** The step as the GPU draws it: noise softening without σ (previews, no floats yet) falls back to `softness`, as
 * accumulate.wgsl does per pixel. */
export function drawnStep(step: Step, sigmaAvailable: boolean): Step {
    if (step.kind !== 'stretch' || step.soften !== 'noise' || sigmaAvailable) return step;
    return { ...step, soften: 'fixed' };
}
