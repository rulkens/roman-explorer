import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { defaultMix } from './defaultMix';

/**
 * The mix an area shows. A picked mix never falls back to the default where the area lacks its
 * filters: an empty mix then means one thing (nothing to show), whatever emptied it.
 */
export function mixFor(coverage: FilterCoverage[], mix: MixLayer[] | null): MixLayer[] {
    if (mix === null) return defaultMix(coverage);
    return mix.filter((layer) => coverage.some((c) => c.filter === layer.filter));
}
