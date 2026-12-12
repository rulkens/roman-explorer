import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** The ranges not wholly inside one fetched range; a partly fetched range is kept whole and refetched. */
export function missingRanges(ranges: Vec2[], fetched: Vec2[]): Vec2[] {
    return ranges.filter(([a, b]) => !fetched.some(([fa, fb]) => fa <= a && b <= fb));
}
