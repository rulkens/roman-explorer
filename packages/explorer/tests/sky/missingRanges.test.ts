import { expect, test } from 'vitest';
import { missingRanges } from '../../src/utils/sky/missingRanges';

test('missingRanges drops a range inside a fetched one and keeps a partial overlap', () => {
    const fetched: [number, number][] = [[10, 20]];
    expect(missingRanges([[12, 15]], fetched)).toEqual([]);
    expect(missingRanges([[10, 20]], fetched)).toEqual([]);
    expect(missingRanges([[18, 25]], fetched)).toEqual([[18, 25]]);
    expect(missingRanges([[1, 5]], fetched)).toEqual([[1, 5]]);
});
