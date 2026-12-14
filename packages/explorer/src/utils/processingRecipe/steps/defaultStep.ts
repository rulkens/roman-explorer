import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import { STEP_REGISTRY } from '../../../processingRecipes/processingRecipes.constants';

/** A kind a processing recipe does not list: its registry defaults, on only when required, so an old file keeps its look. */
export function defaultStep<K extends StepKind>(kind: K): Extract<Step, { kind: K }> {
    const { defaults, required } = STEP_REGISTRY[kind];
    return { ...defaults, enabled: required } as Extract<Step, { kind: K }>;
}
