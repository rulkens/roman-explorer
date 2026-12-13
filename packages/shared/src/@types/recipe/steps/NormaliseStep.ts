import type { FilterId } from '../../filters/FilterId';
import type { FilterNormalise } from '../FilterNormalise';

/**
 * Maps each filter's pooled percentiles [low, high] to [0, 1]; `perFilter` overrides the measured values. `skyFrom`
 * 'neutral' moves each sky so every filter's median lands at one level (see `measuredRanges`).
 */
export type NormaliseStep = {
    kind: 'normalise';
    low: number;
    high: number;
    skyFrom: 'low' | 'neutral';
    perFilter: Record<FilterId, FilterNormalise>;
};
