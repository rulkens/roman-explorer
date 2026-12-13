import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/**
 * Whether noise softening draws for these filters: each has a pooled level-0 σ. The shader falls back to Softness
 * per layer, so one filter without σ is enough for the panel to say Softness.
 */
export function everyFilterHasSigma(
    sigmas: Record<FilterId, number[][]>,
    filters: FilterId[],
): boolean {
    return filters.every((filter) => (sigmas[filter]?.[0]?.length ?? 0) > 0);
}
