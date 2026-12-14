import { expect, test } from 'vitest';
import { weightedMedian } from '../../../src/utils/stack/gains/weightedMedian';

test('weightedMedian follows the weight, not the count', () => {
    expect(weightedMedian([3, 1, 2], [1, 1, 1])).toBe(2);
    expect(weightedMedian([1, 2, 3], [1, 1, 10])).toBe(3);
});
