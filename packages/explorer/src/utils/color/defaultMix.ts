import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { DEFAULT_MIX_FILTERS } from './color.constants';

/** The mix an area shows before anyone picks: the natural-colour three, else its shortest, middle and longest. */
export function defaultMix(coverage: FilterCoverage[]): MixLayer[] {
    // Filter ids sort lexically in wavelength order, so a plain sort is wavelength order.
    const present = coverage.map((c) => c.filter).sort();
    if (present.length === 0) return [];
    const spread = [
        present[0],
        present[Math.floor(present.length / 2)],
        present[present.length - 1],
    ];
    const filters = DEFAULT_MIX_FILTERS.every((f) => present.includes(f))
        ? DEFAULT_MIX_FILTERS
        : spread;
    return [...new Set(filters)].map((filter) => ({ filter }));
}
