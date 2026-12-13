import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { STEP_REGISTRY } from '../../../processingRecipes/processingRecipes.constants';
import { backgroundSummary } from '../../../processingRecipes/steps/backgroundStep.constants';

/**
 * Each processing recipe step's row summary: the registry's, the background's count of tile offsets after it, and an idle
 * step's reason (`idles`) after that. TS cannot correlate `step.kind` with its registry entry, hence the cast.
 */
export function stepSummaries(
    steps: Step[],
    idles: Partial<Record<StepKind, string>>,
    offsets: number,
): Partial<Record<StepKind, string>> {
    return Object.fromEntries(
        steps.map((step) => {
            const summary = (STEP_REGISTRY[step.kind].summary as (s: Step) => string)(step);
            const counted =
                step.kind === 'background' ? backgroundSummary(summary, offsets) : summary;
            const idle = idles[step.kind];
            return [step.kind, idle ? `${counted} · ${idle}` : counted];
        }),
    );
}
