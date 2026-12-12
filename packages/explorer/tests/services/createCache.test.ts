import { expect, test } from 'vitest';
import { createCache } from '../../src/services/cache/createCache';

test('a bounded cache drops its oldest entry past the limit', () => {
    const cache = createCache<string, number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('a', 3); // set again: keeps its age, so it is still the oldest
    cache.set('c', 4);
    expect(cache.has('a')).toBe(false);
    expect([...cache.values()]).toEqual([2, 4]);
    expect(cache.size).toBe(2);
});

test('an unbounded cache keeps everything', () => {
    const cache = createCache<number, number>();
    for (let i = 0; i < 1000; i++) cache.set(i, i);
    expect(cache.size).toBe(1000);
    expect(cache.delete(5)).toBe(true);
    expect(cache.get(5)).toBeUndefined();
});
