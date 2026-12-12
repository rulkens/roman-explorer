import type { FilterChartGeometry } from '../../@types/filters/FilterChartGeometry';

export function wavelengthToX(um: number, geometry: FilterChartGeometry): number {
    return ((um - geometry.minUm) / (geometry.maxUm - geometry.minUm)) * geometry.width;
}
