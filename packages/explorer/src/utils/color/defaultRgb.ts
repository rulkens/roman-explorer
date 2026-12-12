import type { Rgb } from '../../@types/color/Rgb';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { PREFERRED_RGB } from './rgb.constants';

/** Assumes at least one filter; callers show no colour controls for an empty area. */
export function defaultRgb(coverage: FilterCoverage[]): Rgb {
    const present = coverage.map((c) => c.filter).sort();
    if (Object.values(PREFERRED_RGB).every((f) => present.includes(f))) return { ...PREFERRED_RGB };
    return {
        r: present[present.length - 1],
        g: present[Math.floor(present.length / 2)],
        b: present[0],
    };
}
