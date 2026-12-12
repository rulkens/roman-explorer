import { expect, test } from 'vitest';
import { touchResident } from '../../src/store/mosaic/mosaicSaga/utils/touchResident';

const none = new Set<string>();

test('touchResident evicts the least recently used past the limit', () => {
    expect(touchResident(['a', 'b', 'c'], 'd', 3, none)).toEqual({
        resident: ['b', 'c', 'd'],
        evicted: ['a'],
    });
    // A chunk touched again becomes the most recent, so the next eviction passes it by.
    expect(touchResident(['a', 'b', 'c'], 'a', 3, none)).toEqual({
        resident: ['b', 'c', 'a'],
        evicted: [],
    });
});

test('a wanted chunk is never evicted for another', () => {
    expect(touchResident(['a', 'b', 'c'], 'd', 3, new Set(['a']))).toEqual({
        resident: ['a', 'c', 'd'],
        evicted: ['b'],
    });
    // Only wanted chunks left: the set outgrows the limit rather than drop what is on screen.
    expect(touchResident(['a', 'b'], 'c', 2, new Set(['a', 'b', 'c']))).toEqual({
        resident: ['a', 'b', 'c'],
        evicted: [],
    });
});
