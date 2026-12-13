import type { FieldSpec } from '../../../@types/processingRecipe/editor/FieldSpec';

/** One note per distinct issue, naming the options it blocks: "Screen, Lupton: <issue>". */
export function blockedNotes(spec: FieldSpec, blocked: Record<string, string>): string[] {
    if (spec.type !== 'choice') return [];
    const byIssue = new Map<string, string[]>();
    for (const { value, label } of spec.options) {
        if (!Object.hasOwn(blocked, value)) continue;
        byIssue.set(blocked[value], [...(byIssue.get(blocked[value]) ?? []), label]);
    }
    return [...byIssue].map(([issue, labels]) => `${labels.join(', ')}: ${issue}`);
}
