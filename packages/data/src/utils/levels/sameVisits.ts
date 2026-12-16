/** The same file sets, in any order. */
export function sameVisits(a: readonly string[], b: readonly string[]): boolean {
    const held = new Set(a);
    return a.length === b.length && held.size === new Set(b).size && b.every((v) => held.has(v));
}
