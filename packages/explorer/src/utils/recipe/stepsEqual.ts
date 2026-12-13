import type { Step } from '@roman-explorer/shared/@types/recipe/Step';

// Key order differs once a patch has added a field, so JSON.stringify would call equal steps different.
function sameValue(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    return keys.every((key) =>
        sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    );
}

/** Steps compared by value, in order. */
export function stepsEqual(a: Step[], b: Step[]): boolean {
    return sameValue(a, b);
}
