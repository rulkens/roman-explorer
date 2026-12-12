import { expect, test } from 'vitest';
import { coverageMoc } from '../../src/utils/coverageMoc';

test('coverageMoc sorts and de-duplicates', () => {
    expect(coverageMoc([5, 3, 5])).toEqual({ '9': [3, 5] });
});
