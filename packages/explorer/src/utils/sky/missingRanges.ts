/** The ranges not wholly inside one fetched range; a partly fetched range is kept whole and refetched. */
export function missingRanges(
    ranges: [number, number][],
    fetched: [number, number][],
): [number, number][] {
    return ranges.filter(([a, b]) => !fetched.some(([fa, fb]) => fa <= a && b <= fb));
}
