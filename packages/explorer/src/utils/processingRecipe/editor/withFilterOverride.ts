import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';

/**
 * `perFilter` with one override set, or cleared when `value` is undefined. A cleared override
 * leaves no key behind (nor an empty filter entry), so returning to the measured value also
 * returns the processing recipe to equal its source.
 */
export function withFilterOverride(
    perFilter: Record<FilterId, FilterNormalise>,
    filter: FilterId,
    field: keyof FilterNormalise,
    value: number | undefined,
): Record<FilterId, FilterNormalise> {
    const { [field]: _cleared, ...kept } = perFilter[filter] ?? {};
    const entry: FilterNormalise = value === undefined ? kept : { ...kept, [field]: value };
    const { [filter]: _old, ...others } = perFilter;
    return Object.keys(entry).length > 0 ? { ...others, [filter]: entry } : others;
}
