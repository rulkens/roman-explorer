import type { FilterHitSpan } from '../../@types/filters/FilterHitSpan';
import type { ImagingFilter } from '../../@types/filters/ImagingFilter';

/** Contiguous spans over [minUm, maxUm], split at midpoints between band centres so a pointer picks the nearest centre. */
export function filterHitSpans(
    filters: ImagingFilter[],
    minUm: number,
    maxUm: number,
): FilterHitSpan[] {
    const centres = filters.map((f) => (f.minUm + f.maxUm) / 2);
    return filters.map((f, i) => ({
        filter: f.id,
        fromUm: i === 0 ? minUm : (centres[i - 1] + centres[i]) / 2,
        toUm: i === filters.length - 1 ? maxUm : (centres[i] + centres[i + 1]) / 2,
    }));
}
