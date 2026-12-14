import type { FilterId } from '../../../filters/FilterId';
import type { FilterNormalise } from '../../FilterNormalise';

/**
 * ProcessingRecipe step that maps each filter's pooled percentiles [low, high] to [0, 1].
 * `low` and `high` are percentiles (0–100); `high` stops at 99.5.
 * `perFilter` overrides the measured values, keyed by filter.
 */
export type NormaliseStep = {
    kind: 'normalise';
    low: number;
    high: number;
    perFilter: Record<FilterId, FilterNormalise>;
};
