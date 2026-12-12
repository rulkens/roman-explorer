import type { FilterChartGeometry } from '../../@types/filters/FilterChartGeometry';

/** The y the bands stand on: below the wide row, both label rows and the plot. */
export function chartBaseline(geometry: FilterChartGeometry): number {
    return geometry.wideRowHeight + 2 * geometry.labelRowHeight + geometry.plotHeight;
}
