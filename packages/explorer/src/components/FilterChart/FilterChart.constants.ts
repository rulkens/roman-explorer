import type { FilterChartGeometry } from '../../@types/filters/FilterChartGeometry';

export const FILTER_CHART_GEOMETRY: FilterChartGeometry = {
    // --panel-width (300px) - 2 * --space-8 (16px) in shared tokens.css; keep in step.
    width: 268,
    minUm: 0.45,
    maxUm: 2.35,
    ticksUm: [0.5, 1, 1.5, 2],
    minTargetPx: 24,
    // Lengths below are on the token scale (--space-12, --space-7, --control-height, --space-2,
    // --radius-sm); viewBox units, so they are CSS px only at the full width.
    wideRowHeight: 24,
    labelRowHeight: 14,
    plotHeight: 32,
    tickRowHeight: 14,
    bandInset: 4,
    bandRadius: 3,
};

export const FILTER_CHART_IMG_LABEL = 'Filters:';
export const FILTER_CHART_TICK_UNIT = 'µm';
export const FILTER_CHART_GROUP_LABEL = 'Filters';
export const FILTER_CHART_CHECK = '✓';
// viewBox units, the --space-3 rung: fits inside the shortest, narrowest band.
export const FILTER_CHART_CHECK_RADIUS = 6;
// Clears the half-width of the centred "2.0" before the unit starts.
export const FILTER_CHART_TICK_UNIT_GAP = '1.1em';
