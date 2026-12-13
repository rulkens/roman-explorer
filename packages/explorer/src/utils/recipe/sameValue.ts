// A key holding undefined is absent, as JSON writes it: no writer has to remember to omit a key.
const definedKeys = (o: object) =>
    Object.entries(o).flatMap(([key, value]) => (value === undefined ? [] : [key]));

/** Deep equality by value, independent of key order (a patch may add a field, so JSON.stringify would call equal values different). */
export function sameValue(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = definedKeys(a);
    if (keys.length !== definedKeys(b).length) return false;
    return keys.every((key) =>
        sameValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    );
}
