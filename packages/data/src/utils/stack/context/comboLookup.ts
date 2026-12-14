import { contextInputs } from './contextInputs';
import { contextKey } from './contextKey';

/** A per-pixel resolver of `valueOf(key, inputs)` for the input combination that made pixel `p`, cached per key. */
export function comboLookup(
    context: Uint32Array,
    planes: number,
    n: number,
    valueOf: (key: string, inputs: number[]) => number,
): (p: number) => number {
    const known = new Map<string, number>();
    // Neighbouring pixels mostly share their inputs: a one-plane context keeps its last word's value.
    let [lastWord, lastValue] = [-1, 0];
    return (p) => {
        if (planes === 1 && context[p] === lastWord) return lastValue;
        const key = contextKey(context, planes, n, p);
        let value = known.get(key);
        if (value === undefined) {
            value = valueOf(key, contextInputs(context, planes, n, p));
            known.set(key, value);
        }
        if (planes === 1) [lastWord, lastValue] = [context[p], value];
        return value;
    };
}
