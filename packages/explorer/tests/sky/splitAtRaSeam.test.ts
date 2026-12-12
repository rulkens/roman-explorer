import { expect, test } from 'vitest';
import { splitAtRaSeam } from '../../src/services/skyAdapter/utils/splitAtRaSeam';

test('a line away from the seam is one piece, RA mapped to 0..360', () => {
    expect(
        splitAtRaSeam([
            [-170, 10],
            [30, 20],
        ]),
    ).toEqual([
        [
            [190, 10],
            [30, 20],
        ],
    ]);
});

test('a line crossing RA 0 eastward is cut on the seam with the dec interpolated', () => {
    // 350 -> 10 is a 20 degree step with the seam halfway: dec 0 -> 10 is 5 at the seam.
    expect(
        splitAtRaSeam([
            [-10, 0],
            [10, 10],
        ]),
    ).toEqual([
        [
            [350, 0],
            [360, 5],
        ],
        [
            [0, 5],
            [10, 10],
        ],
    ]);
});

test('a line crossing the seam westward is cut the other way, and may cross twice', () => {
    const pieces = splitAtRaSeam([
        [10, 0],
        [-10, 0],
        [10, 0],
    ]);
    expect(pieces).toHaveLength(3);
    expect(pieces[0].at(-1)).toEqual([0, 0]);
    expect(pieces[1]).toEqual([
        [360, 0],
        [350, 0],
        [360, 0],
    ]);
    expect(pieces[2][0]).toEqual([0, 0]);
});

test('no points, no pieces', () => {
    expect(splitAtRaSeam([])).toEqual([]);
});
