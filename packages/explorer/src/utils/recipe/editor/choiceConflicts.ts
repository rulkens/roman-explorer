import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { FieldSpec } from '../../../@types/recipe/editor/FieldSpec';
import { recipeConflicts } from '../recipeConflicts';

/**
 * Per option of a choice field, the message of the issue picking it would add; options that add none are
 * absent. An issue the recipe already has is not blamed on an option, so a recipe already in breach stays editable.
 */
export function choiceConflicts(
    steps: Step[],
    kind: StepKind,
    spec: FieldSpec,
): Record<string, string> {
    if (spec.type !== 'choice') return {};
    const existing = new Set(recipeConflicts(steps).map((issue) => issue.message));
    const blocked: Record<string, string> = {};
    for (const { value, label } of spec.options) {
        const picked = steps.map((s) => (s.kind === kind ? { ...s, [spec.key]: value } : s));
        const added = recipeConflicts(picked as Step[]).find((i) => !existing.has(i.message));
        if (added) blocked[value] = `${label}: ${added.message}`;
    }
    return blocked;
}
