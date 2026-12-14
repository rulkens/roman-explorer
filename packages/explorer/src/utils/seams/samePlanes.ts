import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { BackgroundPlane } from '../../@types/mosaic/BackgroundPlane';
import { sameNumbers } from './sameNumbers';

/** True when both plane sets hold the same filters with exactly the same centres and coefficients. */
export function samePlanes(
    a: Record<FilterId, BackgroundPlane>,
    b: Record<FilterId, BackgroundPlane>,
): boolean {
    const keys = Object.keys(a);
    return (
        keys.length === Object.keys(b).length &&
        keys.every((k) => {
            const p = a[k as FilterId];
            const q = b[k as FilterId];
            return (
                q !== undefined &&
                sameNumbers(p.centre, q.centre) &&
                sameNumbers(p.coefficients, q.coefficients)
            );
        })
    );
}
