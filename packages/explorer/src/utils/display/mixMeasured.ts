import type { Histogram } from '@roman-explorer/data/@types/levels/Histogram';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/** Whether every mixed filter has pooled stats (and the mix is not empty): balance draws only then, as an
 * unmeasured filter's group would be missing from its anchors and tint the rest. */
export function mixMeasured(filters: FilterId[], stats: Record<FilterId, Histogram>): boolean {
    return filters.length > 0 && filters.every((filter) => stats[filter] !== undefined);
}
