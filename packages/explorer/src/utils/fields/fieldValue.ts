import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';

/** The value of one step's field, or undefined when the recipe has no such step. */
export function fieldValue(steps: Step[], kind: StepKind, key: string): unknown {
    const step = steps.find((s) => s.kind === kind);
    return step ? (step as Record<string, unknown>)[key] : undefined;
}
