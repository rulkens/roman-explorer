import { expect, test } from 'vitest';
import { parseShard } from '../../src/utils/skycells/parseShard';

test('parseShard reads k/n', () => {
    expect(parseShard('0/8')).toEqual({ index: 0, count: 8 });
    expect(parseShard('3/8')).toEqual({ index: 3, count: 8 });
});

test('parseShard rejects k >= n, n < 1 and junk', () => {
    expect(() => parseShard('8/8')).toThrow();
    expect(() => parseShard('1/0')).toThrow();
    expect(() => parseShard('x')).toThrow();
});
