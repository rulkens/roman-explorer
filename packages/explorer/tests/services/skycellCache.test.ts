import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import { expect, test } from 'vitest';
import { getSkycellCache, mergeSkycells } from '../../src/services/skycellCache/skycellCache';

const cell = (name: string, corners: Skycell['corners'] = []): Skycell => ({
    name,
    corners,
    programs: [],
    filters: [],
});

test('mergeSkycells merges by name and records ranges', () => {
    const [a, b, b2, c] = [cell('a'), cell('b'), cell('b', [[1, 1]]), cell('c')];
    mergeSkycells([a, b], [[0, 3]]);
    mergeSkycells([b2, c], [[8, 8]]);
    const cache = getSkycellCache();
    expect(cache.byName.size).toBe(3);
    expect(cache.byName.get('b')).toBe(b2);
    expect(cache.fetchedRanges).toEqual([
        [0, 3],
        [8, 8],
    ]);
});
