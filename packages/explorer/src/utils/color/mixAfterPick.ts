import type { MixLayer } from '@roman-explorer/shared/@types/recipe/MixLayer';
import type { MixPick } from '../../@types/color/MixPick';

/** The mix after one pick, kept in wavelength (id) order. */
export function mixAfterPick(mix: MixLayer[], filter: string, pick: MixPick): MixLayer[] {
    const others = mix.filter((layer) => layer.filter !== filter);
    if (pick === 'off') return others;
    const layer: MixLayer = pick === 'auto' ? { filter } : { filter, color: pick };
    return [...others, layer].sort((a, b) => (a.filter < b.filter ? -1 : 1));
}
