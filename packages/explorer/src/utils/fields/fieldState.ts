import type { FieldSpec } from '../../@types/recipe/FieldSpec';
import type { FieldState } from '../../@types/recipe/FieldState';

/**
 * A number field's `showWhen` tested on the drawn steps (`readDrawn`) and on the recipe (`read`): shown where it
 * draws, disabled where only the recipe asks for it, hidden otherwise. The two differ only where data is missing
 * (drawnStep), so with σ this is the plain showWhen rule. Every field of an idle step is disabled: it draws nothing.
 */
export function fieldState(
    spec: FieldSpec,
    read: (key: string) => unknown,
    readDrawn: (key: string) => unknown,
    idle: boolean,
): FieldState {
    if (idle) return 'disabled';
    if (spec.type !== 'number' || !spec.showWhen) return 'shown';
    const { key, equals } = spec.showWhen;
    if (readDrawn(key) === equals) return 'shown';
    return read(key) === equals ? 'disabled' : 'hidden';
}
