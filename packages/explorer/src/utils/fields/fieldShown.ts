import type { FieldSpec } from '../../@types/recipe/FieldSpec';

/** False only for a number field whose `showWhen` key holds another value; absent, not disabled. */
export function fieldShown(spec: FieldSpec, read: (key: string) => unknown): boolean {
    return (
        spec.type !== 'number' || !spec.showWhen || read(spec.showWhen.key) === spec.showWhen.equals
    );
}
