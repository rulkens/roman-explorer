import { expect, test } from 'vitest';
import { coverageMocs } from '../../src/utils/coverage/coverageMocs';

test('coverageMocs gives one normalised MOC per count present', () => {
    const counts = new Map([
        [4, 1],
        [5, 1],
        [6, 1],
        [7, 1],
        [20, 3],
    ]);
    expect(coverageMocs(counts, 3)).toEqual({ 1: { 2: [1] }, 3: { 3: [20] } });
});
