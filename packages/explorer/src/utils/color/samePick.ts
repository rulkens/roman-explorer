import type { MixPick } from '../../@types/color/MixPick';

/** Picks compare by value: a stored colour need not be the palette's own array. */
export function samePick(a: MixPick, b: MixPick): boolean {
    if (typeof a === 'string' || typeof b === 'string') return a === b;
    return a.every((channel, i) => channel === b[i]);
}
