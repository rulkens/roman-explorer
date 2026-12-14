import { describe, expect, it } from 'vitest';
import { solveDense } from '../../../src/utils/seams/solveDense';

describe('solveDense', () => {
    it('solves a system whose first pivot is zero, so it must swap rows', () => {
        const x = solveDense(
            [
                [0, 2, 1],
                [1, 1, 1],
                [2, 1, 3],
            ],
            [7, 6, 13],
        );
        [1, 2, 3].forEach((want, i) => expect(x[i]).toBeCloseTo(want, 12));
    });
});
