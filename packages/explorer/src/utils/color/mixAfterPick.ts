import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { MixPick } from '../../@types/color/MixPick';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { sameValue } from '../processingRecipe/sameValue';
import { defaultMix } from './defaultMix';

/**
 * The mix after one pick, in wavelength (id) order. A null mix is the area's default, so the pick edits that.
 * A result that deep-equals the default is null, whatever the start: defaultMix entries carry no colour, so a
 * coloured mix (NASA map, Fixed hues) never collapses, and an uncoloured list equal to the default is the
 * default. That is what lets "Auto back" clear Modified.
 */
export function mixAfterPick(
    mix: MixLayer[] | null,
    coverage: FilterCoverage[],
    filter: string,
    pick: MixPick,
): MixLayer[] | null {
    const others = (mix ?? defaultMix(coverage)).filter((layer) => layer.filter !== filter);
    const added: MixLayer[] =
        pick === 'off' ? [] : [pick === 'auto' ? { filter } : { filter, color: pick }];
    const next = [...others, ...added].sort((a, b) => (a.filter < b.filter ? -1 : 1));
    return sameValue(next, defaultMix(coverage)) ? null : next;
}
