import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { SkycellCache } from '../@types/skycells/SkycellCache';

const cache: SkycellCache = { byName: new Map(), fetchedRanges: [] };

export function getSkycellCache(): SkycellCache {
    return cache;
}

/** Later cells win by name. Callers dispatch `skycellsMerged` after, so readers re-read the cache. */
export function mergeSkycells(cells: Skycell[], ranges: [number, number][]): void {
    for (const cell of cells) cache.byName.set(cell.name, cell);
    cache.fetchedRanges.push(...ranges);
}
