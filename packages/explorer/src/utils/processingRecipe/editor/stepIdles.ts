import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { DrawFacts } from '../../../@types/mosaic/DrawFacts';
import { STEP_REGISTRY } from '../../../processingRecipes/processingRecipes.constants';

/** Per enabled step that draws nothing now, the registry's reason; TS cannot correlate `step.kind` with its entry. */
export function stepIdles(steps: Step[], facts: DrawFacts): Partial<Record<StepKind, string>> {
    const out: Partial<Record<StepKind, string>> = {};
    for (const step of steps) {
        if (!step.enabled) continue;
        const idle = STEP_REGISTRY[step.kind].idle as
            ((s: Step, f: DrawFacts) => string | null) | undefined;
        const note = idle?.(step, facts);
        if (note) out[step.kind] = note;
    }
    return out;
}
