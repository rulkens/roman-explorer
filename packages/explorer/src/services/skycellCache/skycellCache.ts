import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { SkycellCache } from '../../@types/skycells/SkycellCache';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { createCache } from '../cache/createCache';

export function createSkycellCache(): SkycellCache {
    return { byName: createCache(), fetchedRanges: [] };
}

const cache = createSkycellCache();

export function getSkycellCache(): SkycellCache {
    return cache;
}

/** Later cells win by name. Callers dispatch `skycellsMerged` after, so readers re-read the cache. */
export function mergeSkycells(cells: Skycell[], ranges: Vec2[]): void {
    for (const cell of cells) cache.byName.set(cell.name, cell);
    cache.fetchedRanges.push(...ranges);
}
