import { expect, test } from 'vitest';
import { median } from '../../src/utils/noise/median';

test('median takes the middle value, or the mean of the two middles', () => {
    expect(median([3, -1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNaN();
});
