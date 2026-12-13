import type { FilterId } from '../../filters/FilterId';
import type { FilterNormalise } from '../FilterNormalise';

/** Maps each filter's pooled percentiles [low, high] to [0, 1]; `perFilter` overrides the measured values. */
export type NormaliseStep = {
    kind: 'normalise';
    low: number;
    high: number;
    perFilter: Record<FilterId, FilterNormalise>;
};
