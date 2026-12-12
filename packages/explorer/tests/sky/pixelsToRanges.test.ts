import { expect, test } from 'vitest';
import { pixelsToRanges } from '../../src/utils/sky/pixelsToRanges';

test('pixelsToRanges merges adjacent coarse pixels into one fine range', () => {
    expect(pixelsToRanges([3, 1, 2, 7], 8, 9)).toEqual([
        [4, 15],
        [28, 31],
    ]);
});

test('pixelsToRanges at the fine order is the identity on runs', () => {
    expect(pixelsToRanges([5, 6, 9], 9, 9)).toEqual([
        [5, 6],
        [9, 9],
    ]);
});
