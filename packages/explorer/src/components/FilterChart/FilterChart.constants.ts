import type { FilterChartGeometry } from '../../@types/filters/FilterChartGeometry';

export const FILTER_CHART_GEOMETRY: FilterChartGeometry = {
    // --panel-width (300px) - 2 * --space-8 (16px) in shared tokens.css; keep in step.
    width: 268,
    minUm: 0.45,
    maxUm: 2.35,
    ticksUm: [0.5, 1, 1.5, 2],
    minTargetPx: 24,
};
