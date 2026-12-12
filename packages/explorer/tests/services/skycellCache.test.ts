import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { expect, test } from 'vitest';
import { createSkycellCache, mergeSkycells } from '../../src/services/skycellCache/skycellCache';

const cell = (name: string, corners: Skycell['corners'] = []): Skycell => ({
    name,
    corners,
    programs: [],
    filters: [],
});

test('mergeSkycells merges by name and records ranges', () => {
    const [a, b, b2, c] = [cell('a'), cell('b'), cell('b', [[1, 1]]), cell('c')];
    const cache = createSkycellCache();
    mergeSkycells(cache, [a, b], [[0, 3]]);
    mergeSkycells(cache, [b2, c], [[8, 8]]);
    expect(cache.byName.size).toBe(3);
    expect(cache.byName.get('b')).toBe(b2);
    expect(cache.fetchedRanges).toEqual([
        [0, 3],
        [8, 8],
    ]);
});
