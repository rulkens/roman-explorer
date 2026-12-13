import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';
import { addedIssue } from './addedIssue';

/**
 * Per option of a choice field, the message of the issue picking it would add; options that add none are
 * absent. An issue the processing recipe already has is not blamed on an option, so a processing recipe already in breach stays editable.
 */
export function choiceConflicts(
    steps: Step[],
    kind: StepKind,
    spec: FieldSpec,
): Record<string, string> {
    if (spec.type !== 'choice') return {};
    const blocked: Record<string, string> = {};
    for (const { value } of spec.options) {
        const picked = steps.map((s) => (s.kind === kind ? { ...s, [spec.key]: value } : s));
        const added = addedIssue(steps, picked as Step[]);
        if (added) blocked[value] = added.message;
    }
    return blocked;
}
