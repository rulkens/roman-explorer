import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { defaultMix } from './defaultMix';

/**
 * The mix an area shows: null (a processing recipe that leaves the mix to the area) is the area's default; a list
 * never falls back to it where the area lacks its filters, so an empty mix means one thing (nothing to show).
 */
export function mixFor(coverage: FilterCoverage[], mix: MixLayer[] | null): MixLayer[] {
    if (mix === null) return defaultMix(coverage);
    return mix.filter((layer) => coverage.some((c) => c.filter === layer.filter));
}
