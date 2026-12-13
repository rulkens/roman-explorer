/** True when `u` and `v` hold the same numbers in the same order; a WCS matches only exactly. */
export function sameNumbers(u: readonly number[], v: readonly number[]): boolean {
    return u.length === v.length && u.every((x, i) => x === v[i]);
}
