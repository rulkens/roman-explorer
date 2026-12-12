import { expect, test } from 'vitest';
import { MAX_RANGES } from '../../src/api.constants';
import { parseHpRanges } from '../../src/utils/parseHpRanges';

test('parseHpRanges accepts ranges', () => {
    expect(parseHpRanges('0-3,10-10')).toEqual([
        [0, 3],
        [10, 10],
    ]);
});

test.each([
    '3-1',
    'a-b',
    '-1-2',
    String(12 * 4 ** 9) + '-' + String(12 * 4 ** 9),
    Array(MAX_RANGES + 1)
        .fill('0-1')
        .join(','),
    '',
])('parseHpRanges rejects %s', (param) => expect(parseHpRanges(param)).toBeNull());

test('parseHpRanges rejects null', () => {
    expect(parseHpRanges(null)).toBeNull();
});
