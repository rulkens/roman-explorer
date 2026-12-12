import type { Rgb } from '../../@types/color/Rgb';
import type { RgbOverride } from '../../@types/color/RgbOverride';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import type { RootState } from '../../@types/store/RootState';
import { resolveRgb } from '../../utils/color/resolveRgb';

export function selectOverride({ color }: RootState): RgbOverride {
    return color.override;
}

export function selectOpacity({ color }: RootState): number {
    return color.opacity;
}

/**
 * The channels shown for an area. Takes the area's coverage because its skycells come from the
 * cache, which lives outside the store. A fresh object per call: under useAppSelector, pass shallowEqual.
 */
export function selectResolvedRgb({ color }: RootState, coverage: FilterCoverage[]): Rgb {
    return resolveRgb(coverage, color.override);
}
