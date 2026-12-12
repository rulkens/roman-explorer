import type { Rgb } from '../../@types/color/Rgb';
import type { RgbOverride } from '../../@types/color/RgbOverride';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { defaultRgb } from './defaultRgb';

/** A pick survives moving to another area only where that area has the filter. */
export function resolveRgb(coverage: FilterCoverage[], override: RgbOverride): Rgb {
    const fallback = defaultRgb(coverage);
    const has = (filter: string | undefined): filter is string =>
        filter !== undefined && coverage.some((c) => c.filter === filter);
    return {
        r: has(override.r) ? override.r : fallback.r,
        g: has(override.g) ? override.g : fallback.g,
        b: has(override.b) ? override.b : fallback.b,
    };
}
