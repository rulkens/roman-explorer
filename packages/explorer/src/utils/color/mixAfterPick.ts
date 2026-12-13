import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import type { MixPick } from '../../@types/color/MixPick';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { sameValue } from '../recipe/sameValue';
import { defaultMix } from './defaultMix';

/**
 * The mix after one pick, in wavelength (id) order. A null mix is the area's default, so the pick edits that;
 * a result equal to the default stays null, which keeps "Auto again" from marking the recipe modified.
 */
export function mixAfterPick(
    mix: MixLayer[] | null,
    coverage: FilterCoverage[],
    filter: string,
    pick: MixPick,
): MixLayer[] | null {
    const others = (mix ?? defaultMix(coverage)).filter((layer) => layer.filter !== filter);
    if (pick === 'off') return others;
    const layer: MixLayer = pick === 'auto' ? { filter } : { filter, color: pick };
    const next = [...others, layer].sort((a, b) => (a.filter < b.filter ? -1 : 1));
    return mix === null && sameValue(next, defaultMix(coverage)) ? null : next;
}
