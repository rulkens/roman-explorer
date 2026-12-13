import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import { defaultStep } from './defaultStep';

/**
 * `step` as its `source` processing recipe holds it (the registry default without a source), still on or off as
 * it is: a reset puts back values, never the switch.
 */
export function resetStep(step: Step, source: ProcessingRecipe | undefined): Step {
    const held = source?.steps.find((s) => s.kind === step.kind) ?? defaultStep(step.kind);
    return { ...held, enabled: step.enabled };
}
