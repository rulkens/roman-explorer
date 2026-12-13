import type { FieldSpec } from '../../@types/processingRecipe/editor/FieldSpec';
import type { FieldState } from '../../@types/processingRecipe/editor/FieldState';

/**
 * A number field's `showWhen` tested on the drawn steps (`readDrawn`) and on the processing recipe (`read`): shown where it
 * draws, disabled where only the processing recipe asks for it, hidden otherwise. The two differ only where data is missing
 * (drawnStep), so with σ this is the plain showWhen rule. An idle step's number fields are disabled (it draws nothing);
 * its choices stay live, since a choice (Luminance's filter) can be what makes it draw again.
 */
export function fieldState(
    spec: FieldSpec,
    read: (key: string) => unknown,
    readDrawn: (key: string) => unknown,
    idle = false,
): FieldState {
    if (idle && spec.type === 'number') return 'disabled';
    if (spec.type !== 'number' || !spec.showWhen) return 'shown';
    const { key, equals } = spec.showWhen;
    if (readDrawn(key) === equals) return 'shown';
    return read(key) === equals ? 'disabled' : 'hidden';
}
