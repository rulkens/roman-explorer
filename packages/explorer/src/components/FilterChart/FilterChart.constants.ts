import type { FilterChartGeometry } from '../../@types/filters/FilterChartGeometry';

export const FILTER_CHART_GEOMETRY: FilterChartGeometry = {
    // --panel-width (300px) - 2 * --space-8 (16px) in shared tokens.css; keep in step.
    width: 268,
    minUm: 0.45,
    maxUm: 2.35,
    minTargetPx: 24,
    // Lengths below are on the token scale (--space-12, --space-7, --control-height, --space-5,
    // --space-2, --radius-sm); viewBox units, so they are CSS px only at the full width.
    wideRowHeight: 24,
    labelRowHeight: 14,
    plotHeight: 32,
    dotRowHeight: 10,
    bandInset: 4,
    bandRadius: 3,
    dotRadius: 3,
};

export const FILTER_CHART_IMG_LABEL = 'Filters:';
export const FILTER_CHART_GROUP_LABEL = 'Filters';
