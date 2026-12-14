import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { expect, test } from 'vitest';
import { nearestFirst } from '../../src/utils/mosaic/nearestFirst';

/** A 0.1° square cell centred on `ra`, on the equator. */
const cellAt = (ra: number) => ({
    ra,
    corners: [
        [ra - 0.05, -0.05],
        [ra + 0.05, -0.05],
        [ra + 0.05, 0.05],
        [ra - 0.05, 0.05],
    ] as Vec2[],
});

test('nearestFirst orders by angle from the centre, across RA 0', () => {
    // From RA 0.05: 359.95 is 0.1° away across the seam, 0.5 is 0.45° and 2 is 1.95°.
    const cells = [cellAt(2), cellAt(0.5), cellAt(359.95)];
    expect(nearestFirst(cells, [0.05, 0]).map(({ ra }) => ra)).toEqual([359.95, 0.5, 2]);
});
