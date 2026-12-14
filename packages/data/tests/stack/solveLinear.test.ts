import { expect, test } from 'vitest';
import { solveLinear } from '../../src/utils/stack/solveLinear';

test('solveLinear solves a system that needs a row swap', () => {
    // 0·x + 2y = 4 and 3x + y = 5: the zero pivot forces a swap; x = 1, y = 2.
    const [x, y] = solveLinear(
        [
            [0, 2],
            [3, 1],
        ],
        [4, 5],
    );
    expect(x).toBeCloseTo(1, 12);
    expect(y).toBeCloseTo(2, 12);
});
